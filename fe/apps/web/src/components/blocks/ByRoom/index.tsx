"use client"

import type { ReactNode } from "react"
import { useIsPreviewColumn } from "@/hooks/sim"

/** The same part of a preview for a page with room for two columns and for one read top to bottom. */
type ByRoomProps = {
    readonly wide: ReactNode
    readonly narrow: ReactNode
}

/** Draws the one that fits; the server draws the wide page. */
export const ByRoom = (props: ByRoomProps): ReactNode => (useIsPreviewColumn() ? props.narrow : props.wide)
