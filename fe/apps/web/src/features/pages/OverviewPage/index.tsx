import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { API_VENDOR_IDS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { OverviewPageBase } from "./component"

/** The document title of this page. */
export const overviewMetadata = async (): Promise<Metadata> =>
    simMetadata((await getTranslations("app.overview"))("title"))

/** The overview: how to connect and what each vendor does. */
export const OverviewPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("app.overview")
    const description = t("description", { count: API_VENDOR_IDS.length })
    return <OverviewPageBase props={{ title: t("title"), description, side: t("side") }} />
}
