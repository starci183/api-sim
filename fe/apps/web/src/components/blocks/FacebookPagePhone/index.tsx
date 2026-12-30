"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { initialsOf, useMetaPage } from "@/hooks/phone"
import { useVendorAccount } from "@/hooks/sim"
import { FacebookPagePhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** Whether the Page is the played person's live one, and what the message button does. */
type FacebookPagePhoneProps = { readonly isLive?: boolean; readonly onMessage?: () => void }

/** The Page of the shop: what the app published and what the owner posted, with likes and comments as the played person, or answered and hidden as the Page. */
export const FacebookPagePhone = (props: FacebookPagePhoneProps): ReactElement | null => {
    const t = useTranslations("phones.facebook")
    const format = useFormatter()
    const account = useVendorAccount("meta")
    const page = useMetaPage(props.isLive === true, account.name)
    if (page.isDown) return null
    return (
        <FacebookPagePhoneBase
            props={{
                name: account.name,
                logo: account.logo,
                cover: account.cover,
                initials: initialsOf(account.name),
                category: account.kind,
                description: account.description,
                followers: format.number(account.followers, { notation: "compact" }),
                isVerified: account.verified,
                posts: page.posts?.map((post) => ({
                    ...post,
                    liked: post.likes === 0 ? "" : format.number(post.likes, { notation: "compact" }),
                    counted: t("comments", { count: post.comments.length }),
                })),
                open: page.open,
                isAtNewest: page.isAtNewest,
                answering: page.target === null ? null : t("answering", { name: page.target.author }),
                hint: page.isPage && page.target === null ? t("hint", { name: account.name }) : null,
                me: {
                    name: page.person,
                    initial: initialsOf(page.person),
                    picture: page.isPage ? account.logo : null,
                },
                draft: page.draft,
                screen: { label: t("screen"), clock: page.now, battery: BATTERY },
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
                    hide: t("hide"),
                    unhide: t("unhide"),
                    hidden: t("hidden"),
                    cancel: t("cancel"),
                    write: t("write"),
                    send: t("send"),
                },
            }}
            on={{
                ...(props.onMessage === undefined || page.isPage ? {} : { message: props.onMessage }),
                ...(page.isPage ? {} : { like: page.like }),
                openPost: page.openPost,
                answer: page.answer,
                hide: page.hide,
                write: page.write,
                submit: page.submit,
            }}
        />
    )
}
