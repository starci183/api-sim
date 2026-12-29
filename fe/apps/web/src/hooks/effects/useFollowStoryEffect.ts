"use client"

import { useEffect } from "react"
import { useDemoStoryStore } from "@/hooks/zustand/demo-story"
import { navigation } from "@/modules/routes"

/** Where a story goes on. */
export interface StoryPlace {
    /** The run and the screen: a reader who turns to another screen is left there until the story moves on. */
    readonly key: string
    /** The address of the screen. */
    readonly href: string
}

/** Turns the page to the screen the story goes on at, once for each change of screen. */
export const useFollowStoryEffect = (place: StoryPlace | null): void => {
    const router = navigation.useRouter()
    const pathname = navigation.usePathname()
    const { followed, follow } = useDemoStoryStore()
    const key = place?.key
    const href = place?.href

    useEffect(() => {
        if (key === undefined || href === undefined || key === followed) return
        follow(key)
        if (pathname !== href) router.replace(href)
    }, [key, href, followed, follow, pathname, router])
}
