import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readAgodaCalls } from "@/modules/preview"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { AgodaPageBase } from "./component"

/** The document title of this page. */
export const agodaPageMetadata = (): Metadata => simMetadata(VENDORS.agoda.name)

/** The Agoda desk; `?tab=` opens its settings. */
export const AgodaPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <AgodaPageBase
        props={{ header: await readVendorHeader("agoda", props.searchParams), calls: await readAgodaCalls() }}
    />
)
