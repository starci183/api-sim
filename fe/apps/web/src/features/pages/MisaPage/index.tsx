import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readMisaCalls } from "@/modules/preview"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { MisaPageBase } from "./component"

/** The document title of this page. */
export const misaPageMetadata = (): Metadata => simMetadata(VENDORS.misa.name)

/** The MISA AMIS workbench; `?tab=` opens its settings. */
export const MisaPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <MisaPageBase
        props={{ header: await readVendorHeader("misa", props.searchParams), calls: await readMisaCalls() }}
    />
)
