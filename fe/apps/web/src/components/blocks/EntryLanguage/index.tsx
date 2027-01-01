"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useLanguage } from "@/hooks/i18n"
import { EntryLanguageBase } from "./component"

/** The languages under the form of an entry page; choosing one opens the same page in it. */
export const EntryLanguage = (): ReactElement => {
    const t = useTranslations("app.shell")
    const names = useTranslations("app.shell.languages")
    const language = useLanguage()
    return (
        <EntryLanguageBase
            props={{
                label: t("language"),
                languages: [
                    { id: "vi", label: names("vi") },
                    { id: "en", label: names("en") },
                ],
                current: language.current,
            }}
            on={{ change: language.change }}
        />
    )
}
