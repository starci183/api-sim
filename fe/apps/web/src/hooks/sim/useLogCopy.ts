"use client"

import { useTranslations } from "next-intl"
import { API_VENDOR_IDS, VENDORS } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { LOG_KINDS } from "@/modules/simulation"

/** The id of the choice that narrows nothing. */
const ALL = "all"

/** The fixed words of the log screen. */
export interface LogScreenWords {
    readonly title: string
    readonly table: string
    readonly time: string
    readonly vendor: string
    readonly kind: string
    readonly action: string
    readonly result: string
    readonly duration: string
    readonly search: string
    readonly clearSearch: string
    readonly failedOnly: string
    readonly filterKind: string
    readonly filterVendor: string
    readonly noMatch: string
    readonly clear: string
    readonly emptyTitle: string
    readonly emptyHint: string
    readonly emptyAction: string
    readonly emptyHref: string
    readonly errorHint: string
    readonly replay: string
    readonly close: string
    readonly facts: string
    readonly folds: string
    readonly loadOlder: string
    readonly goneTitle: string
    readonly goneText: string
}

/** One choice of a filter. */
interface LogChoice {
    readonly id: string
    readonly label: string
}

/** The words of the log's screen and the choices of its filters. */
export interface LogCopy {
    readonly all: string
    readonly kinds: ReadonlyArray<LogChoice>
    readonly vendors: ReadonlyArray<LogChoice>
    readonly errorTitle: string
    readonly captionOf: (count: number) => string
    readonly words: LogScreenWords
}

/** The words of the log's screen and the choices of its filters. */
export const useLogCopy = (): LogCopy => {
    const t = useTranslations("app.log")
    return {
        all: ALL,
        kinds: [{ id: ALL, label: t("allKinds") }, ...LOG_KINDS.map((id) => ({ id, label: t(`kinds.${id}`) }))],
        vendors: [
            { id: ALL, label: t("allVendors") },
            ...API_VENDOR_IDS.map((id) => ({ id, label: VENDORS[id].name })),
        ],
        errorTitle: t("errorTitle"),
        captionOf: (count: number): string => t("caption", { count }),
        words: {
            title: t("title"),
            table: t("table"),
            time: t("columns.time"),
            vendor: t("columns.vendor"),
            kind: t("columns.kind"),
            action: t("columns.action"),
            result: t("columns.result"),
            duration: t("columns.duration"),
            search: t("search"),
            clearSearch: t("clearSearch"),
            failedOnly: t("failedOnly"),
            filterKind: t("filterKind"),
            filterVendor: t("filterVendor"),
            noMatch: t("noMatch"),
            clear: t("clear"),
            emptyTitle: t("empty"),
            emptyHint: t("emptyHint"),
            emptyAction: t("emptyAction"),
            emptyHref: APP_ROUTES.overview,
            errorHint: t("errorHint"),
            replay: t("replay"),
            close: t("detail.close"),
            facts: t("detail.facts"),
            folds: t("detail.folds"),
            loadOlder: t("loadOlder"),
            goneTitle: t("detail.goneTitle"),
            goneText: t("detail.goneText"),
        },
    }
}
