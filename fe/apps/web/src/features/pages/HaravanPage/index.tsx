import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { HaravanPageBase } from "./component"

/** The document title of this page. */
export const haravanPageMetadata = (): Metadata => simMetadata(VENDORS.haravan.name)

/** The Haravan workbench; `?tab=` opens its settings. */
export const HaravanPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <HaravanPageBase props={await readVendorHeader("haravan", props.searchParams)} />
)
