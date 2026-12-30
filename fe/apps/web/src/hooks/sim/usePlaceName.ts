"use client"

import { useTranslations } from "next-intl"
import { navigation, placeOf } from "@/modules/routes"

/** The pages whose head a phone leaves to the bar; a vendor's page keeps its own, with its two tabs. */
export const usePlaceName = (): string => {
    const t = useTranslations("app.shell")
    const names: Readonly<Record<string, string>> = {
        overview: t("overview"),
        logs: t("logs"),
        connect: t("connect"),
        profiles: t("person"),
    }
    return names[placeOf(navigation.usePathname()) ?? ""] ?? ""
}
