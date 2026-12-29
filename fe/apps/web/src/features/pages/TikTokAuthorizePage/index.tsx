import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { consentMetadata } from "@/modules/metadata"
import { TikTokAuthorizePageBase } from "./component"

/** What the address carries. */
type TikTokAuthorizePageProps = {
    readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>>
}

/** The document title of this page. */
export const tikTokAuthorizePageMetadata = async (): Promise<Metadata> =>
    consentMetadata((await getTranslations("app.consent.titles"))("tiktok"))

/** The permission page the vendor port sends a person to. */
export const TikTokAuthorizePage = async (props: TikTokAuthorizePageProps): Promise<ReactElement> => {
    const { request } = await props.searchParams
    return <TikTokAuthorizePageBase props={{ requestId: typeof request === "string" ? request : "" }} />
}
