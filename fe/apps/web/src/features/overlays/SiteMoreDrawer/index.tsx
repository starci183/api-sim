"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useLanguage } from "@/hooks/i18n"
import { useAccount } from "@/hooks/sim"
import { useSiteSheetStore } from "@/hooks/zustand/site-sheet"
import { docsHref, personToneOf } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { SiteMoreDrawerBase } from "./component"

/** The sheet behind "More" of the phone's bar. */
export const SiteMoreDrawer = (): ReactElement => {
    const t = useTranslations("app.shell")
    const names = useTranslations("app.shell.languages")
    const language = useLanguage()
    const { isSignedIn, email, profile, signOut } = useAccount()
    const isOpen = useSiteSheetStore((state) => state.sheet === "more")
    const close = useSiteSheetStore((state) => state.close)
    return (
        <SiteMoreDrawerBase
            props={{
                isOpen,
                title: t("more"),
                closeLabel: t("closeSheet"),
                connect: t("connect"),
                connectHref: APP_ROUTES.connect,
                person: t("person"),
                personHref: APP_ROUTES.profiles,
                personNow: profile === undefined ? t("noPerson") : t("personNow", { name: profile.name }),
                personName: profile?.name ?? t("noPerson"),
                personTone: personToneOf(profile?.color),
                docs: t("docs"),
                docsHref: docsHref(useLocale()),
                languageLabel: t("language"),
                languages: [
                    { id: "vi", label: names("vi") },
                    { id: "en", label: names("en") },
                ],
                language: language.current,
                accountLabel: t("yourAccount"),
                account: isSignedIn ? email : "",
                signOut: t("signOut"),
            }}
            on={{
                close,
                changeLanguage: (locale) => {
                    close()
                    language.change(locale)
                },
                signOut: () => {
                    close()
                    signOut()
                },
            }}
        />
    )
}
