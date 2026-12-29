import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { DynamicsPageBase } from "./component"

/** The document title of this page. */
export const dynamicsPageMetadata = (): Metadata => simMetadata(VENDORS.dynamics365.name)

/** The Dynamics 365 workbench; `?tab=` opens its settings. */
export const DynamicsPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <DynamicsPageBase props={await readVendorHeader("dynamics365", props.searchParams)} />
)
