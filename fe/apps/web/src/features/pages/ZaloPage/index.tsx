import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDOR_NAMES } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { ZaloPageBase } from "./component"

/** The document title of this page. */
export const zaloPageMetadata = (): Metadata => simMetadata(VENDOR_NAMES.zalo)

/** The Zalo screens, chosen by `?tab=`. */
export const ZaloPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <ZaloPageBase props={await readVendorHeader("zalo", ["chat", "templates", "settings"], props.searchParams)} />
)
