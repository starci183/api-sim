"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useLanguage } from "@/hooks/i18n"
import { useAccount } from "@/hooks/sim"
import { docsHref, VENDOR_IDS, VENDOR_NAMES } from "@/modules/config"
import { APP_ROUTES, navigation, placeOf } from "@/modules/routes"
import { SiteNavigationBase } from "./component"

/** The side bar of every page of the tool, on a wide screen. */
export const SiteNavigation = (): ReactElement => {
    const t = useTranslations("app.shell")
    const names = useTranslations("app.shell.languages")
    const language = useLanguage()
    const { isSignedIn, email, profile, tone, signOut } = useAccount()
    const [isAccountOpen, setIsAccountOpen] = useState(false)
    return (
        <SiteNavigationBase
            props={{
                label: t("places"),
                overview: t("overview"),
                overviewHref: APP_ROUTES.overview,
                logs: t("logs"),
                logsHref: APP_ROUTES.logs,
                vendorsLabel: t("vendors"),
                vendors: VENDOR_IDS.map((id) => ({ id, label: VENDOR_NAMES[id], href: APP_ROUTES[id] })),
                linkLabel: t("link"),
                connect: t("connect"),
                connectHref: APP_ROUTES.connect,
                current: placeOf(navigation.usePathname()) ?? "",
                isSignedIn,
                isAccountOpen,
                accountMenu: t("accountMenu"),
                name: profile?.name ?? t("noPerson"),
                role: profile === undefined ? "" : t("playing"),
                tone,
                personEmail: profile?.email ?? "",
                playingLabel: t("playingFake"),
                switchPerson: t("switchPerson"),
                switchHref: APP_ROUTES.profiles,
                docs: t("docs"),
                docsHref: docsHref(useLocale()),
                languageLabel: t("language"),
                languages: [
                    { id: "vi", label: names("vi") },
                    { id: "en", label: names("en") },
                ],
                language: language.current,
                accountLabel: t("yourAccountLong"),
                account: email,
                signOut: t("signOut"),
            }}
            on={{ setAccountOpen: setIsAccountOpen, changeLanguage: language.change, signOut }}
        />
    )
}
