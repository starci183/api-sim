"use client"

import { VENDOR_IDS, type VendorId } from "@/modules/config"
import { useStoryRun } from "./useStoryRun"

/** Whose webhooks and calls are looked at: every vendor of the story on screen, and without one the vendor of the page. */
export const useStoryVendors = (vendor: VendorId | undefined): ReadonlyArray<VendorId> => {
    const story = useStoryRun()?.story
    if (story !== undefined) return VENDOR_IDS.filter((id) => story.vendors.includes(id))
    return vendor === undefined ? [] : [vendor]
}
