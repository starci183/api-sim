import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDOR_NAMES } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { MetaPageBase } from "./component"

/** The document title of this page. */
export const metaPageMetadata = (): Metadata => simMetadata(VENDOR_NAMES.meta)

/** The Meta screens, chosen by `?tab=`. */
export const MetaPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <MetaPageBase
        props={await readVendorHeader("meta", ["messenger", "page", "instagram", "settings"], props.searchParams)}
    />
)
