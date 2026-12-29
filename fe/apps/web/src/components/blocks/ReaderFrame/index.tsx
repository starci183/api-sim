"use client"

import type { ReactNode } from "react"
import { useSession } from "@/hooks/auth"

/** The same page in the frame of a guest and in the frame of a reader with a session. */
type ReaderFrameProps = {
    readonly guest: ReactNode
    readonly member: ReactNode
}

/** Stands a page that is open to everyone in the reader's own frame; until the session is known, that is the guest's. */
export const ReaderFrame = (props: ReaderFrameProps): ReactNode =>
    useSession().status === "signed-in" ? props.member : props.guest
