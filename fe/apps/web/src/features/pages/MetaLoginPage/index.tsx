import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { consentMetadata } from "@/modules/metadata"
import { MetaLoginPageBase } from "./component"

/** What the address carries. */
type MetaLoginPageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const metaLoginPageMetadata = async (): Promise<Metadata> =>
    consentMetadata((await getTranslations("app.consent.titles"))("meta"))

/** The permission page the vendor port sends a person to. */
export const MetaLoginPage = async (props: MetaLoginPageProps): Promise<ReactElement> => {
    const { request } = await props.searchParams
    return <MetaLoginPageBase props={{ requestId: typeof request === "string" ? request : "" }} />
}
