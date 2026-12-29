import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDOR_NAMES } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { SepayPageBase } from "./component"

/** The document title of this page. */
export const sepayPageMetadata = (): Metadata => simMetadata(VENDOR_NAMES.sepay)

/** The SePay screens, chosen by `?tab=`. */
export const SepayPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <SepayPageBase
        props={await readVendorHeader("sepay", ["transactions", "transfer", "webhook"], props.searchParams)}
    />
)
