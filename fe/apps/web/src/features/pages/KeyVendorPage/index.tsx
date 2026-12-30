import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS, type VendorId } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { KeyVendorPageBase } from "./component"

/** The document title of the page of ezCloud. */
export const ezcloudPageMetadata = (): Metadata => simMetadata(VENDORS.ezcloud.name)

/** The document title of the page of iPOS.vn. */
export const iposPageMetadata = (): Metadata => simMetadata(VENDORS.ipos.name)

/** The vendor whose keys are kept. */
type KeyVendorPageProps = { readonly vendor: VendorId }

/** The page of a vendor of which only a pair of keys is kept. */
export const KeyVendorPage = (props: KeyVendorPageProps): ReactElement => (
    <KeyVendorPageBase props={{ vendor: props.vendor, title: VENDORS[props.vendor].name }} />
)
