import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readKiotVietCalls } from "@/modules/preview"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { KiotVietPageBase } from "./component"

/** The document title of this page. */
export const kiotVietPageMetadata = (): Metadata => simMetadata(VENDORS.kiotviet.name)

/** The KiotViet workbench; `?tab=` opens its settings. */
export const KiotVietPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <KiotVietPageBase
        props={{ header: await readVendorHeader("kiotviet", props.searchParams), calls: await readKiotVietCalls() }}
    />
)
