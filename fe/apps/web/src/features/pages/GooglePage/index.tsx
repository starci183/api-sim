import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDOR_NAMES } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { GooglePageBase } from "./component"

/** The document title of this page. */
export const googlePageMetadata = (): Metadata => simMetadata(VENDOR_NAMES.google)

/** The Google screens, chosen by `?tab=`. */
export const GooglePage = async (props: VendorPageProps): Promise<ReactElement> => (
    <GooglePageBase
        props={await readVendorHeader("google", ["calendar", "sheets", "drive", "settings"], props.searchParams)}
    />
)
