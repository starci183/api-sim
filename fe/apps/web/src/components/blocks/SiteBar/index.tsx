"use client"

import { useTranslations } from "next-intl"
import { useEffect, useRef, type ReactElement } from "react"
import { useSession, useSignOut } from "@/hooks/auth"
import { useCurrentProfile } from "@/hooks/sim"
import { VENDOR_IDS, VENDOR_NAMES } from "@/modules/config"
import { APP_ROUTES, navigation } from "@/modules/routes"
import { SiteBarBase } from "./component"

/** The bar of every page: the places of the simulator and who the reader is. */
export const SiteBar = (): ReactElement => {
    const t = useTranslations("app.shell")
    const router = navigation.useRouter()
    const pathname = navigation.usePathname()
    const { profile, signOut: forgetProfile } = useCurrentProfile()
    const { status } = useSession()
    const { signOut } = useSignOut()
    const isLeaving = useRef(false)
    const isSignedIn = status === "signed-in"
    // The profile is forgotten only once the sign-out succeeded; a vendor sign-in screen keeps it without a session.
    useEffect(() => {
        if (!isLeaving.current || status !== "signed-out") return
        isLeaving.current = false
        forgetProfile()
        router.replace(APP_ROUTES.signin)
    }, [status, forgetProfile, router])
    const places = [
        { id: "home", label: t("overview"), href: APP_ROUTES.overview },
        ...VENDOR_IDS.map((id) => ({ id, label: VENDOR_NAMES[id], href: APP_ROUTES[id] })),
        { id: "logs", label: t("logs"), href: APP_ROUTES.logs },
        { id: "profiles", label: t("profiles"), href: APP_ROUTES.profiles },
    ]
    return (
        <SiteBarBase
            props={{
                brand: t("brand"),
                overflow: t("more"),
                account: profile?.name ?? t("chooseProfile"),
                switchProfile: t("switchProfile"),
                signOut: t("signOut"),
                navigation: isSignedIn ? places.map((place) => ({ ...place, isCurrent: place.href === pathname })) : [],
                isSignedIn,
            }}
            on={{
                switchProfile: () => router.push(APP_ROUTES.profiles),
                signOut: () => {
                    isLeaving.current = true
                    signOut()
                },
            }}
        />
    )
}
