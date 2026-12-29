"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useState } from "react"
import type { MetaPhoneComment, MetaPhonePost, PhoneComment, PhonePerson, PhonePost } from "@/modules/types"
import { firstLetter, shopPictureSrc } from "./phone.shared"
import { useMetaPhone } from "./useMetaPhone"

/** The Page of one shop and what the person does on it. */
export interface MetaPageRead {
    readonly name: string
    readonly logo: string | null
    readonly cover: string | null
    readonly initial: string
    readonly category: string
    readonly description: string
    readonly followers: number
    readonly isVerified: boolean
    readonly clock: string
    /** Nothing until the state of the shop is read. */
    readonly posts: ReadonlyArray<PhonePost> | undefined
    readonly me: PhonePerson
    /** The post whose comments are open, or null. */
    readonly open: PhonePost | null
    /** The comment being answered, or null. */
    readonly target: PhoneComment | null
    readonly draft: string
    readonly write: (draft: string) => void
    readonly submit: () => void
    readonly openPost: (id: string | null) => void
    readonly answer: (id: string | null) => void
    readonly like: (id: string) => void
}

/** The Page shows published posts, the newest first; a hidden comment and its answers only to the one who wrote it. */
const visible = (comments: ReadonlyArray<MetaPhoneComment>, me: string): ReadonlyArray<MetaPhoneComment> => {
    const hidden = new Set(comments.filter((each) => each.hidden && each.profileId !== me).map((each) => each.id))
    return comments.filter((each) => !hidden.has(each.id) && !hidden.has(each.parentId ?? ""))
}

/** A comment's answers stand under it, in the order they were written. */
const threaded = (comments: ReadonlyArray<MetaPhoneComment>): ReadonlyArray<MetaPhoneComment> =>
    comments
        .filter((each) => each.parentId === null)
        .flatMap((top) => [top, ...comments.filter((each) => each.parentId === top.id)])

/** Which comments are open, which one is being answered and what is written under them. */
const useSheet = () => {
    const [openId, setOpenId] = useState<string | null>(null)
    const [targetId, setTargetId] = useState<string | null>(null)
    const [draft, setDraft] = useState("")
    return {
        openId,
        targetId,
        draft,
        write: setDraft,
        answer: setTargetId,
        open: (id: string | null) => {
            setOpenId(id)
            setTargetId(null)
            setDraft("")
        },
        sent: () => {
            setDraft("")
            setTargetId(null)
        },
    }
}

/** The Page of a shop as the person who plays a customer sees it. */
export const useMetaPage = (shopId?: string): MetaPageRead => {
    const sample = useTranslations("preview")
    const format = useFormatter()
    const phone = useMetaPhone(shopId)
    const sheet = useSheet()
    const page = phone.shop?.accounts.facebook
    const name = page?.name ?? sample("shop")
    const profileId = phone.profile?.id
    const now = phone.now === undefined ? undefined : new Date(phone.now)
    const when = (at: string): string =>
        now === undefined ? "" : format.relativeTime(new Date(at), { now, style: "short" })
    const comment = (one: MetaPhoneComment): PhoneComment => {
        const author =
            one.profileId === null ? name : (phone.profiles?.find((each) => each.id === one.profileId)?.name ?? "")
        return {
            id: one.id,
            author,
            initial: firstLetter(author),
            isPage: one.profileId === null,
            isReply: one.parentId !== null,
            text: one.message,
            when: when(one.at),
        }
    }
    const shown = (post: MetaPhonePost): PhonePost => ({
        id: post.id,
        text: post.message,
        picture: post.attachments.find((each) => each.type === "image")?.url ?? null,
        when: when(post.at),
        likes: post.likes,
        isLiked: profileId !== undefined && post.likedBy?.includes(profileId) === true,
        comments: threaded(visible(post.comments, profileId ?? "")).map((each) => comment(each)),
    })
    const posts = phone.isLive
        ? phone.state?.posts
              .filter((post) => post.platform === "messenger" && post.status === "published")
              .toSorted((left, right) => Date.parse(right.at) - Date.parse(left.at))
              .map((post) => shown(post))
        : []
    const open = posts?.find((post) => post.id === sheet.openId) ?? null
    const target = open?.comments.find((each) => each.id === sheet.targetId) ?? null
    const me = phone.profile?.name ?? ""
    return {
        name,
        logo: shopPictureSrc(page?.logo ?? null),
        cover: shopPictureSrc(page?.cover ?? null),
        initial: page === undefined ? sample("initials") : firstLetter(name),
        category: page?.kind ?? sample("messenger.category"),
        description: page?.description ?? "",
        followers: page?.followers ?? 0,
        isVerified: page?.verified ?? false,
        clock: now === undefined ? "" : format.dateTime(now, { hour: "2-digit", minute: "2-digit" }),
        posts,
        me: { name: me, initial: firstLetter(me) },
        open,
        target,
        draft: sheet.draft,
        write: sheet.write,
        submit: () => {
            const message = sheet.draft.trim()
            if (message === "" || open === null || profileId === undefined) return
            const parent = target === null ? {} : { parentId: target.id }
            void phone.act("comments", { postId: open.id, profileId, message, ...parent })
            sheet.sent()
        },
        openPost: sheet.open,
        answer: sheet.answer,
        like: (id) => {
            if (profileId !== undefined) void phone.act("likes", { postId: id, profileId })
        },
    }
}
