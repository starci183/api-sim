import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { simMetadata } from "@/modules/metadata"
import { readVendorSignIn, type VendorPageProps } from "@/modules/workspace"
import { ZaloPermissionPageBase } from "./component"

/** The document title of this page. */
export const zaloPermissionPageMetadata = async (): Promise<Metadata> =>
    simMetadata((await getTranslations("app.consent.titles"))("zalo"))

/** The sign-in screen the vendor port sends a person to. */
export const ZaloPermissionPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <ZaloPermissionPageBase props={await readVendorSignIn("zalo", props.searchParams)} />
)
