"use client"

import { useLocale } from "next-intl"
import { useEffect, useState } from "react"
import { useGetSignInOptionsSwr } from "@/hooks/swr"
import { apiUrl } from "@/modules/config"
import { navigation, safeNextPath } from "@/modules/routes"

/** The ways into the tool, as an entry page offers them. */
export interface EntryDoors {
    /** Google is on; false until the server says so. */
    readonly hasGoogle: boolean
    /** The browser is leaving for Google. */
    readonly isLeaving: boolean
    readonly startGoogle: () => void
    /** False only when the server said nobody can make an account. */
    readonly canSignUp: boolean
}

/** Reads which doors the server offers and leads the browser to Google, to come back to `next` when it stays on this site. */
export const useEntryDoors = (next: string | undefined): EntryDoors => {
    const locale = useLocale()
    const { data: options } = useGetSignInOptionsSwr()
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
    return { hasGoogle: options?.google === true, isLeaving, startGoogle, canSignUp: options?.signup !== "closed" }
}
