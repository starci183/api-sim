import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { readVendorCalls } from "@/modules/preview"
import { LogsPageBase } from "./component"

/** The document title of this page. */
export const logsMetadata = async (): Promise<Metadata> => simMetadata((await getTranslations("app.log"))("title"))

/** The log of every vendor, with filters. */
export const LogsPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("app.log")
    return <LogsPageBase props={{ title: t("title"), calls: await readVendorCalls() }} />
}
