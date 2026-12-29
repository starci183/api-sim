import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { ZaloPageBase } from "./component"

/** The document title of this page. */
export const zaloPageMetadata = (): Metadata => simMetadata(VENDORS.zalo.name)

/** What Zalo is set to; the person plays on its preview. */
export const ZaloPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <ZaloPageBase props={await readVendorHeader("zalo", props.searchParams)} />
)
