import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { readVendorSignIn, type VendorPageProps } from "@/modules/workspace"
import { MetaLoginPageBase } from "./component"

/** The document title of this page. */
export const metaLoginPageMetadata = async (): Promise<Metadata> =>
    simMetadata((await getTranslations("app.consent.titles"))("meta"))

/** The sign-in screen the vendor port sends a person to. */
export const MetaLoginPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <MetaLoginPageBase props={await readVendorSignIn("meta", props.searchParams)} />
)
