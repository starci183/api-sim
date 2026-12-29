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
    const { isSignedIn, email, played, signOut } = useAccount()
    const nowKey = played?.email === "" ? "ownerNow" : "personNow"
    const now = played === undefined ? t("noPerson") : t(nowKey, { name: played.name })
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
                personNow: now,
                personName: played?.name ?? t("noPerson"),
                personTone: played?.tone ?? personToneOf(undefined),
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
