import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { readVendorSignIn, type VendorPageProps } from "@/modules/workspace"
import { GoogleConsentPageBase } from "./component"

/** The document title of this page. */
export const googleConsentPageMetadata = async (): Promise<Metadata> =>
    simMetadata((await getTranslations("app.consent.titles"))("google"))

/** The sign-in screen the vendor port sends a person to. */
export const GoogleConsentPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <GoogleConsentPageBase props={await readVendorSignIn("google", props.searchParams)} />
)
