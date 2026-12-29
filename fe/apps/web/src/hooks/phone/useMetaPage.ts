"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useState } from "react"
import { useProfiles, usePhoneWorld } from "@/hooks/sim"
import { useGetSimClockSwr } from "@/hooks/swr"
import { metaPageIdOf, metaPostsOf } from "@/modules/vendor-state"
import type { MetaPhonePost, PhoneComment, PhonePost } from "@/modules/types"
import { initialsOf } from "./phone.shared"
import { useArrivals } from "./useArrivals"

/** The posts of a Page and what the played person does on them. */
export interface MetaPageRead {
    readonly isDown: boolean
    /** Nothing until the data is read; a sample has none. */
    readonly posts: ReadonlyArray<PhonePost> | undefined
    readonly person: string
    readonly now: string
    /** The post whose comments are open, or null. */
    readonly open: PhonePost | null
    /** It opened for a comment that arrived: the newest ones are what one looks at. */
    readonly isAtNewest: boolean
    /** The comment being answered, or null. */
    readonly target: PhoneComment | null
    readonly draft: string
    readonly write: (draft: string) => void
    readonly submit: () => void
    readonly openPost: (id: string | null) => void
    readonly answer: (id: string | null) => void
    readonly like: (id: string) => void
}

type Comments = MetaPhonePost["comments"]

/** A hidden comment and its answers stand only for the one who wrote it. */
const visible = (comments: Comments, personId: string): Comments => {
    const hidden = new Set(comments.filter((each) => each.hidden && each.profileId !== personId).map((each) => each.id))
    return comments.filter((each) => !hidden.has(each.id) && !hidden.has(each.parentId ?? ""))
}

/** A comment's answers stand under it, in the order they were written. */
const threaded = (comments: Comments): Comments =>
    comments
        .filter((each) => each.parentId === null)
        .flatMap((top) => [top, ...comments.filter((each) => each.parentId === top.id)])

/** Which comments are open, which one is being answered and what is written under them. */
const useSheet = (arrivedAt: string | null) => {
    // nothing until the reader opened or closed one: until then the post a comment just arrived at is open
    const [chosen, setChosen] = useState<string | null | undefined>(undefined)
    const openId = chosen === undefined ? arrivedAt : chosen
    const [targetId, setTargetId] = useState<string | null>(null)
    const [draft, setDraft] = useState("")
    return {
        openId,
        isLed: chosen === undefined,
        targetId,
        draft,
        write: setDraft,
        answer: setTargetId,
        open: (id: string | null) => {
            setChosen(id)
            setTargetId(null)
            setDraft("")
        },
        sent: () => {
            setDraft("")
            setTargetId(null)
        },
    }
}

/** The published posts of the Page as the played person sees them; `pageName` signs what the Page wrote. */
const usePosts = (isLive: boolean, pageName: string) => {
    const format = useFormatter()
    const world = usePhoneWorld("meta", isLive)
    const clock = useGetSimClockSwr(isLive).data?.now
    const { profiles } = useProfiles()
    const all = metaPostsOf(world.state)?.filter((post) => post.platform === "messenger" && post.status === "published")
    const isNew = useArrivals(
        `${world.personId}:${metaPageIdOf(world.state)}`,
        all?.flatMap((post) => [post.id, ...post.comments.map((comment) => comment.id)]),
    )
    const when = (at: string): string => {
        if (clock === undefined) return ""
        // the clock was read a moment ago: what came since is of now, not of the future
        const now = new Date(clock)
        return format.relativeTime(new Date(Math.min(Date.parse(at), now.getTime())), { now, style: "short" })
    }
    const commentOf = (one: Comments[number]): PhoneComment => {
        const author =
            one.profileId === null ? pageName : (profiles?.find((each) => each.id === one.profileId)?.name ?? "")
        return {
            id: one.id,
            author,
            initial: initialsOf(author),
            isPage: one.profileId === null,
            isReply: one.parentId !== null,
            text: one.message,
            when: when(one.at),
            isNew: isNew(one.id),
        }
    }
    const posts = all
        ?.toSorted((left, right) => Date.parse(right.at) - Date.parse(left.at))
        .map((post): PhonePost => ({
            id: post.id,
            text: post.message,
            picture: post.attachments.find((each) => each.type === "image")?.url ?? null,
            when: when(post.at),
            likes: post.likes,
            isLiked: post.likedBy?.includes(world.personId) === true,
            isNew: isNew(post.id),
            comments: threaded(visible(post.comments, world.personId)).map((each) => commentOf(each)),
        }))
    return { world, posts: isLive ? posts : [] }
}

/** The Page of the shop as the person who plays a customer sees it, or an empty sample of it. */
export const useMetaPage = (isLive: boolean, pageName: string): MetaPageRead => {
    const sample = useTranslations("preview")
    const { world, posts } = usePosts(isLive, pageName)
    const sheet = useSheet(posts?.find(({ comments }) => comments.some(({ isNew }) => isNew))?.id ?? null)
    const open = posts?.find((post) => post.id === sheet.openId) ?? null
    const target = open?.comments.find((each) => each.id === sheet.targetId) ?? null
    return {
        isDown: isLive && world.isDown,
        posts,
        person: isLive ? world.person : sample("person"),
        now: world.now,
        open,
        isAtNewest: sheet.isLed,
        target,
        draft: sheet.draft,
        write: sheet.write,
        submit: () => {
            const message = sheet.draft.trim()
            if (message === "" || open === null) return
            const parent = target === null ? {} : { parentId: target.id }
            void world.run("comments", { postId: open.id, message, ...parent })
            sheet.sent()
        },
        openPost: sheet.open,
        answer: sheet.answer,
        like: (id) => void world.run("likes", { postId: id }),
    }
}
