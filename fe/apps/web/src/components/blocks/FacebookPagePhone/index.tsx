"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useMetaPage } from "@/hooks/phone"
import { FacebookPagePhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The shop whose Page it is, the first shop when left out; and what the message button does. */
type FacebookPagePhoneProps = { readonly shop?: string; readonly onMessage?: () => void }

/** The Page of a shop: what the app published and what the owner posted, with likes and comments as the played person. */
export const FacebookPagePhone = (props: FacebookPagePhoneProps): ReactElement => {
    const t = useTranslations("phones.facebook")
    const sample = useTranslations("preview")
    const format = useFormatter()
    const page = useMetaPage(props.shop)
    return (
        <FacebookPagePhoneBase
            props={{
                name: page.name,
                logo: page.logo,
                cover: page.cover,
                initials: page.initial,
                category: page.category,
                description: page.description,
                followers: format.number(page.followers, { notation: "compact" }),
                isVerified: page.isVerified,
                posts: page.posts?.map((post) => ({
                    ...post,
                    liked: post.likes === 0 ? "" : format.number(post.likes, { notation: "compact" }),
                    counted: t("comments", { count: post.comments.length }),
                })),
                open: page.open,
                answering: page.target === null ? null : t("answering", { name: page.target.author }),
                me: page.me,
                draft: page.draft,
                screen: { label: sample("page.title"), clock: page.clock, battery: BATTERY },
                words: {
                    back: t("back"),
                    search: t("search"),
                    more: t("more"),
                    followers: t("followers"),
                    message: t("message"),
                    follow: t("follow"),
                    tabs: t("tabs"),
                    posts: t("posts"),
                    about: t("about"),
                    photos: t("photos"),
                    empty: t("empty"),
                    like: t("like"),
                    comment: t("comment"),
                    share: t("share"),
                    photo: t("photo"),
                    cover: t("cover"),
                    sheet: t("sheet"),
                    close: t("close"),
                    author: t("author"),
                    reply: t("reply"),
                    cancel: t("cancel"),
                    write: t("write"),
                    send: t("send"),
                },
            }}
            on={{
                ...(props.onMessage === undefined ? {} : { message: props.onMessage }),
                like: page.like,
                openPost: page.openPost,
                answer: page.answer,
                write: page.write,
                submit: page.submit,
            }}
        />
    )
}
