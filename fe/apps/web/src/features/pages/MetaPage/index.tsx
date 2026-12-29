import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { MetaPageBase } from "./component"

/** The document title of this page. */
export const metaPageMetadata = (): Metadata => simMetadata(VENDORS.meta.name)

/** The Facebook and Instagram workbench; `?tab=` opens its settings. */
export const MetaPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <MetaPageBase props={await readVendorHeader("meta", props.searchParams)} />
)
