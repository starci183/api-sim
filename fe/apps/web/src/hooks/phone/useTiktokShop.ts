"use client"

import { useState } from "react"
import { usePhoneWorld } from "@/hooks/sim"
import { tiktokShopOf, type TiktokStateVideo } from "@/modules/vendor-state"

/** The shop's page on the video app, as a stranger sees it. */
export interface TiktokShop {
    readonly isDown: boolean
    readonly isRead: boolean
    readonly username: string
    readonly bio: string
    readonly following: number
    /** The public videos, the newest first; nothing until they are read. */
    readonly videos: ReadonlyArray<TiktokStateVideo> | undefined
    /** The video on the screen, if one was opened. */
    readonly open: TiktokStateVideo | undefined
    readonly clock: string
    readonly watch: (videoId: string) => void
    /** Goes on to the next video, and round to the first. */
    readonly next: () => void
    readonly close: () => void
}

/** Reads TikTok for the shop on screen. */
export const useTiktokShop = (): TiktokShop => {
    const world = usePhoneWorld("tiktok", true)
    const [openId, setOpenId] = useState("")
    const shop = tiktokShopOf(world.state)
    const videos = shop?.videos
    const at = videos?.findIndex((each) => each.id === openId) ?? -1
    return {
        isDown: world.isDown,
        isRead: shop !== undefined,
        username: shop?.account.username ?? "",
        bio: shop?.account.bio ?? "",
        following: shop?.account.following ?? 0,
        videos,
        open: videos?.[at],
        clock: world.now,
        watch: setOpenId,
        next: () => setOpenId(videos?.[(at + 1) % videos.length]?.id ?? ""),
        close: () => setOpenId(""),
    }
}
