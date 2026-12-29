"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { initialsOf, useArrivals, useTiktokShop } from "@/hooks/phone"
import { useShops, useVendorAccount } from "@/hooks/sim"
import { staticsUrl } from "@/modules/config"
import { TikTokPhoneBase } from "./component"

/** How full the battery of the phone is, in percent. */
const BATTERY = 73

/** The still of a video, by the colour its data names for the cover. */
const stillOf = (color: string): string => `${staticsUrl()}/preview/video-${color}.webp`

/** The shop's page on the video app, live: a video the app under test posts moves in here. */
export const TikTokPhone = (): ReactElement | null => {
    const t = useTranslations("phones.tiktok")
    const format = useFormatter()
    const shop = useTiktokShop()
    const account = useVendorAccount("tiktok")
    const shops = useShops()
    const { isNew } = useArrivals(
        shops.shop?.id ?? "",
        shop.videos?.map((each) => each.id),
    )
    const videos = shop.videos ?? []
    const liked = videos.reduce((sum, each) => sum + each.likes, 0)
    const viewsOf = (views: number): string => t("views", { count: format.number(views) })
    const film = shop.open
    if (shop.isDown) return null
    return (
        <TikTokPhoneBase
            props={{
                screen: { label: t("label"), clock: shop.clock, battery: BATTERY },
                isLoading: !shop.isRead,
                name: account.name,
                initials: initialsOf(account.name),
                logo: account.logo,
                isFollowed: shop.isFollowed,
                handle: `@${account.handle === "" ? shop.username : account.handle}`,
                bio: account.description,
                counts: [
                    { label: t("following"), value: format.number(shop.following) },
                    { label: t("followers"), value: format.number(account.followers + (shop.isFollowed ? 1 : 0)) },
                    { label: t("likes"), value: format.number(liked) },
                ],
                cells: videos.map((video) => ({
                    id: video.id,
                    isNew: isNew(video.id),
                    color: video.coverColor,
                    still: stillOf(video.coverColor),
                    views: viewsOf(video.views),
                    label: t("watch", { title: video.title }),
                })),
                film:
                    film === undefined
                        ? undefined
                        : {
                              color: film.coverColor,
                              still: stillOf(film.coverColor),
                              title: film.title,
                              views: viewsOf(film.views),
                              likes: format.number(film.likes),
                              comments: format.number(film.comments),
                              shares: format.number(film.shares),
                          },
                words: {
                    loading: t("loading"),
                    follow: t("follow"),
                    followed: t("followed"),
                    empty: t("empty"),
                    back: t("back"),
                    next: t("next"),
                    likes: t("likes"),
                    comments: t("comments"),
                    shares: t("shares"),
                },
            }}
            on={{ watch: shop.watch, next: shop.next, close: shop.close, follow: shop.follow }}
        />
    )
}
