import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { ConnectPageBase } from "./component"

/** The document title of this page. */
export const connectMetadata = async (): Promise<Metadata> => simMetadata((await getTranslations("connect"))("title"))

/** Connect an AI program: its keys and its setup. */
export const ConnectPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("connect")
    return <ConnectPageBase props={{ title: t("title") }} />
}
