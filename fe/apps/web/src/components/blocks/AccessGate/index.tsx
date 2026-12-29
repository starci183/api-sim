"use client"

import { useTranslations } from "next-intl"
import { useEffect, type ReactElement } from "react"
import { useSession } from "@/hooks/auth"
import { useCurrentProfile } from "@/hooks/sim"
import { APP_ROUTES, isOpenRoute, navigation, profilesHref, safeNextPath, signInHref } from "@/modules/routes"
import { AccessGateBase } from "./component"

/** The `next` of the address, read where it is used so the gate needs no search-params boundary. */
const nextOfAddress = (): string | undefined => new URLSearchParams(window.location.search).get("next") ?? undefined

/**
 * Sends each reader where they may be: without a session to the sign-in page, signed in without a profile to the profiles,
 * and from the sign-in page on to the page they came for. The landing and the doors of the sign-in stay open; a vendor's sign-in screen
 * needs a session but no chosen profile.
 */
export const AccessGate = (): ReactElement => {
    const t = useTranslations("app.shell")
    const router = navigation.useRouter()
    const pathname = navigation.usePathname()
    const { status } = useSession()
    const { profile, isReady } = useCurrentProfile()
    const isFrontDoor = pathname === APP_ROUTES.signin
    const isOpen = isFrontDoor || isOpenRoute(pathname)
    // A vendor's sign-in screen reads the profiles of the control API, which needs an account too.
    const needsSignIn = pathname !== APP_ROUTES.home && !pathname.startsWith("/auth/") && status === "signed-out"
    const needsProfile = !isOpen && status === "signed-in" && isReady && !profile && pathname !== APP_ROUTES.profiles
    const isArriving = isFrontDoor && status === "signed-in" && isReady
    const hasProfile = profile !== undefined
    useEffect(() => {
        const here = `${pathname}${window.location.search}`
        if (needsSignIn) router.replace(signInHref(here))
        if (needsProfile) router.replace(profilesHref(here))
        if (!isArriving) return
        const next = safeNextPath(nextOfAddress())
        router.replace(hasProfile || next === APP_ROUTES.profiles ? next : profilesHref(next))
    }, [needsSignIn, needsProfile, isArriving, hasProfile, pathname, router])
    const isLeaving = needsSignIn || needsProfile
    return <AccessGateBase props={{ isLeaving, message: needsProfile ? t("needProfile") : t("needSignIn") }} />
}
