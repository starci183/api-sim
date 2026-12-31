import type { PreviewFilling } from "@/modules/types"

/**
 * A hotel app with one phone desk: it has no button for what a guest does, so the quick call books for the played
 * person, and the open record holds the jobs.
 */
export const phoneDeskPreview = (
    vendor: "agoda" | "expedia",
    bookLabel: string,
    calls: PreviewFilling["calls"],
): PreviewFilling => ({
    vendor,
    screens: null,
    desk: { skin: "phone", usesPlayed: true },
    quick: [{ id: "book", label: bookLabel, action: "book", body: {} }],
    calls,
})
