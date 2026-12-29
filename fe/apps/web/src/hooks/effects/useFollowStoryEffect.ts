"use client"

import { useEffect } from "react"
import { useDemoStoryStore } from "@/hooks/zustand/demo-story"
import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import { navigation } from "@/modules/routes"

/** How long the phone that is left takes to go back to its place; until then it uncovers what the next one covers. */
const BACK_MS = 400

/** Where a story goes on. */
export interface StoryPlace {
    /** The run and the screen: a reader who turns to another screen is left there until the story moves on. */
    readonly key: string
    /** The address of the screen. */
    readonly href: string
}

/** Turns the page to the screen the story goes on at, once for each change of screen; a phone over the whole window stays so. */
export const useFollowStoryEffect = (place: StoryPlace | null): void => {
    const router = navigation.useRouter()
    const pathname = navigation.usePathname()
    const { followed, follow, isGrownBack, grownBack } = useDemoStoryStore()
    const open = usePreviewPaneStore((state) => state.open)
    const key = place?.key
    const href = place?.href

    useEffect(() => {
        if (key === undefined || href === undefined || key === followed) return
        const isElsewhere = pathname !== href
        follow(key, isElsewhere && usePreviewPaneStore.getState().pane === "zoom")
        if (isElsewhere) router.replace(href)
    }, [key, href, followed, follow, pathname, router])

    useEffect(() => {
        // leaving the last screen closed the phone; the next one opens it once it stands there
        if (!isGrownBack || pathname !== href) return undefined
        const back = setTimeout(() => {
            grownBack()
            open("zoom")
        }, BACK_MS)
        return () => clearTimeout(back)
    }, [isGrownBack, grownBack, open, pathname, href])
}
