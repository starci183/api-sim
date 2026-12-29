import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { TravelokaPageBase } from "./component"

/** The document title of this page. */
export const travelokaPageMetadata = (): Metadata => simMetadata(VENDORS.traveloka.name)

/** The Traveloka workbench; `?tab=` opens its settings. */
export const TravelokaPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <TravelokaPageBase props={await readVendorHeader("traveloka", props.searchParams)} />
)
