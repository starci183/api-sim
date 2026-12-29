import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { consentMetadata } from "@/modules/metadata"
import { ZaloPermissionPageBase } from "./component"

/** What the address carries. */
type ZaloPermissionPageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const zaloPermissionPageMetadata = async (): Promise<Metadata> =>
    consentMetadata((await getTranslations("app.consent.titles"))("zalo"))

/** The permission page the vendor port sends a person to. */
export const ZaloPermissionPage = async (props: ZaloPermissionPageProps): Promise<ReactElement> => {
    const { request } = await props.searchParams
    return <ZaloPermissionPageBase props={{ requestId: typeof request === "string" ? request : "" }} />
}
