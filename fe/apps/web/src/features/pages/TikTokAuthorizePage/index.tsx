import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { readVendorSignIn, type VendorPageProps } from "@/modules/workspace"
import { TikTokAuthorizePageBase } from "./component"

/** The document title of this page. */
export const tikTokAuthorizePageMetadata = async (): Promise<Metadata> =>
    simMetadata((await getTranslations("app.consent.titles"))("tiktok"))

/** The sign-in screen the vendor port sends a person to. */
export const TikTokAuthorizePage = async (props: VendorPageProps): Promise<ReactElement> => (
    <TikTokAuthorizePageBase props={await readVendorSignIn("tiktok", props.searchParams)} />
)
