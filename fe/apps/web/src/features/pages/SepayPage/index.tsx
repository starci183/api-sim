import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { SepayPageBase } from "./component"

/** The document title of this page. */
export const sepayPageMetadata = (): Metadata => simMetadata(VENDORS.sepay.name)

/** What SePay is set to; the person plays on its preview. */
export const SepayPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <SepayPageBase props={await readVendorHeader("sepay", props.searchParams)} />
)
