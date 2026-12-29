import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { GooglePageBase } from "./component"

/** The document title of this page. */
export const googlePageMetadata = (): Metadata => simMetadata(VENDORS.google.name)

/** What Google is set to; the person plays on its preview. */
export const GooglePage = async (props: VendorPageProps): Promise<ReactElement> => (
    <GooglePageBase props={await readVendorHeader("google", props.searchParams)} />
)
