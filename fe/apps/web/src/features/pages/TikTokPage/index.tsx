import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDOR_NAMES } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { TikTokPageBase } from "./component"

/** The document title of this page. */
export const tikTokPageMetadata = (): Metadata => simMetadata(VENDOR_NAMES.tiktok)

/** The TikTok workbench; `?tab=` opens its settings. */
export const TikTokPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <TikTokPageBase props={await readVendorHeader("tiktok", props.searchParams)} />
)
