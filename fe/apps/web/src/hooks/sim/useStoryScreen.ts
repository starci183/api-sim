"use client"

import { usePreviewPaneStore } from "@/hooks/zustand/preview-pane"
import type { VendorId } from "@/modules/config"
import type { PreviewScreenId } from "@/modules/types"
import { useStoryScene } from "./useStoryScene"

/**
 * The phone to show in the place of the page's own while a story happens elsewhere; nothing while the page's own is the right one.
 *
 * @param vendor The vendor of the page; left out on a page of no vendor.
 */
export const useStoryScreen = (vendor: VendorId | undefined): PreviewScreenId | undefined => {
    const scene = useStoryScene()
    // turning the page would close the enlarged phone, so there the screens of the page's own vendor change in place too
    const isEnlarged = usePreviewPaneStore((state) => state.pane === "zoom")
    if (scene === null) return undefined
    return scene.vendor === vendor && !(isEnlarged && scene.isNamed) ? undefined : scene.screen
}
