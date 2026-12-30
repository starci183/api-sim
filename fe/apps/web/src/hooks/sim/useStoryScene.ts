"use client"

import { useEffect, useState } from "react"
import { placeToWatch, transferOf } from "@/modules/simulation"
import type { VendorId } from "@/modules/config"
import type { PreviewScreenId, StoryScene } from "@/modules/types"
import { useLogWords } from "./useLogWords"
import { useStoryRun, type StoryOnScreen } from "./useStoryRun"

/** How long the receipt of a transfer is looked at, at speed 1, though the app may answer at once. */
const RECEIPT_MS = 2800

/** The screen a vendor shows where a story names none; one that only keeps keys has none. */
const MAIN_SCREENS: Readonly<Record<VendorId, PreviewScreenId | null>> = {
    zalo: "zalo",
    meta: "messenger",
    telegram: "telegram",
    sepay: "sepay",
    google: "google",
    tiktok: "tiktok",
    dynamics365: "dynamics365",
    booking: "booking",
    kiotviet: "kiotviet",
    haravan: "haravan",
    sapo: "sapo",
    agoda: "agoda",
    expedia: "expedia",
    misa: "misa",
    trip: "trip",
    traveloka: "traveloka",
    ezcloud: null,
    ipos: null,
}

/** The screens a story names by itself. */
const NAMED_SCREENS: ReadonlyArray<PreviewScreenId> = ["messenger", "instagram", "facebook"]

/** Where the story on screen happens now; null while none is there. */
export const useStoryScene = (): StoryScene | null => {
    const { vendorIdOf } = useLogWords()
    const played = useStoryRun()
    const [seenReceipt, setSeenReceipt] = useState("")
    const { paidId, speed } = paidIn(played)

    useEffect(() => {
        if (paidId === "" || paidId === seenReceipt) return undefined
        const leave = setTimeout(() => setSeenReceipt(paidId), RECEIPT_MS / speed)
        return () => clearTimeout(leave)
    }, [paidId, seenReceipt, speed])

    if (played === undefined) return null
    if (paidId !== "" && paidId !== seenReceipt) return { vendor: "sepay", screen: "sepay", isNamed: false }
    const place = placeToWatch(played.story, played.run)
    const vendor = place === undefined ? undefined : vendorIdOf(place.vendor)
    if (vendor === undefined) return null
    const named = NAMED_SCREENS.find((id) => id === place?.screen)
    const screen = named ?? MAIN_SCREENS[vendor]
    return screen === null ? null : { vendor, screen, isNamed: named !== undefined }
}

/** The transfer a playing story has just made, and how fast the story plays. */
interface PaidInStory {
    /** An empty string while there is none. */
    readonly paidId: string
    readonly speed: number
}

const paidIn = (played: StoryOnScreen | undefined): PaidInStory => {
    const transfer = played?.run.stage === "playing" ? transferOf(played.run) : undefined
    return { paidId: transfer?.isDone === true ? transfer.id : "", speed: played?.run.speed ?? 1 }
}
