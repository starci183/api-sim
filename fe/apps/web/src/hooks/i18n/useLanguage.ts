"use client"

import { useLocale } from "next-intl"
import { i18n } from "@/modules/i18n"
import { navigation } from "@/modules/routes"

/** The language of the page and the way to change it. */
export interface Language {
    readonly current: string
    /** Opens this very page in another language; anything else than a language of the tool does nothing. */
    readonly change: (locale: string) => void
}

/** The reader's language: it is part of the address, so changing it goes to the same page under the other one. */
export const useLanguage = (): Language => {
    const router = navigation.useRouter()
    const pathname = navigation.usePathname()
    return {
        current: useLocale(),
        change: (chosen) => {
            const locale = i18n.locales.find((each) => each === chosen)
            if (locale !== undefined) router.replace(`${pathname}${window.location.search}`, { locale })
        },
    }
}
