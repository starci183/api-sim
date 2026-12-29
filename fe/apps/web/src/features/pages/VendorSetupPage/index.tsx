import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { VendorSetupPageBase, type SetupVendor } from "./component"

/** The document title of the setup of Zalo. */
export const zaloSetupMetadata = (): Metadata => simMetadata(VENDORS.zalo.name)

/** The document title of the setup of Meta. */
export const metaSetupMetadata = (): Metadata => simMetadata(VENDORS.meta.name)

/** The document title of the setup of Telegram. */
export const telegramSetupMetadata = (): Metadata => simMetadata(VENDORS.telegram.name)

/** Props for {@link VendorSetupPage}. */
type VendorSetupPageProps = VendorPageProps & { readonly vendor: SetupVendor }

/** What one vendor is set to; the person plays on its previews. */
export const VendorSetupPage = async (props: VendorSetupPageProps): Promise<ReactElement> => (
    <VendorSetupPageBase
        props={{ ...(await readVendorHeader(props.vendor, props.searchParams)), vendor: props.vendor }}
    />
)
