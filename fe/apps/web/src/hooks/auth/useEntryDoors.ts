"use client"

import { useLocale } from "next-intl"
import { useEffect, useState } from "react"
import { useGetSignInOptionsSwr } from "@/hooks/swr"
import { apiUrl } from "@/modules/config"
import { navigation, safeNextPath } from "@/modules/routes"
import { useSession } from "./useSession"

/** The ways into the tool, as an entry page offers them. */
export interface EntryDoors {
    /** Whether the server offers Google; `off` too when it could not be asked. */
    readonly google: "asking" | "on" | "off"
    /** The browser is leaving for Google. */
    readonly isLeaving: boolean
    readonly startGoogle: () => void
    /** False only when the server said nobody can make an account. */
    readonly canSignUp: boolean
    /** The server lets in listed addresses only, with Google too. */
    readonly isByList: boolean
}

/** Reads which doors the server offers and leads the browser to Google, to come back to `next` when it stays on this site. */
export const useEntryDoors = (next: string | undefined): EntryDoors => {
    const locale = useLocale()
    // The reads start afresh once the session settles, so the options wait for it (a late session is not waited for) and are asked once.
    const session = useSession()
    const { data: options, error } = useGetSignInOptionsSwr(session.status !== "unknown" || session.isLate === true)
    const answered = options?.google === true ? "on" : "off"
    const google = options === undefined && error === undefined ? "asking" : answered
    const [isLeaving, setIsLeaving] = useState(false)
    // A page the browser kept while the reader was at Google comes back as it was left: the button must work again.
    useEffect(() => {
        const onShow = (event: PageTransitionEvent): void => {
            if (event.persisted) setIsLeaving(false)
        }
        window.addEventListener("pageshow", onShow)
        return () => window.removeEventListener("pageshow", onShow)
    }, [])
    const startGoogle = (): void => {
        setIsLeaving(true)
        const returnTo = navigation.getPathname({ href: safeNextPath(next), locale })
        window.location.assign(`${apiUrl()}/auth/google?returnTo=${encodeURIComponent(returnTo)}`)
    }
    return {
        google,
        isLeaving,
        startGoogle,
        canSignUp: options?.signup !== "closed",
        isByList: options?.signup === "allowlist",
    }
}
