"use client"

import type { ReactNode } from "react"
import { useStoryScreen } from "@/hooks/sim"
import type { VendorId } from "@/modules/config"
import type { PreviewScreenId } from "@/modules/types"

/** The phones a story may be seen on, and the one that stands there without a story. */
type StoryPhoneProps = {
    /** The vendor of the page, whose own phone stays while the story is there; left out where no vendor has the page. */
    readonly vendor?: VendorId
    readonly own: ReactNode
    /** A vendor without a phone is left out: its own screen stays. */
    readonly phones: Readonly<Partial<Record<PreviewScreenId, ReactNode>>>
}

/** The phone that shows what a playing story does now: the chat, then the customer's bank, then the review. The page stays where it is. */
export const StoryPhone = (props: StoryPhoneProps): ReactNode => {
    const screen = useStoryScreen(props.vendor)
    return screen === undefined ? props.own : (props.phones[screen] ?? props.own)
}
