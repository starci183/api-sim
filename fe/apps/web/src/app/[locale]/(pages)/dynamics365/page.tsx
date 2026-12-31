import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VendorSetupPage } from "@/features/pages/VendorSetupPage"
import { vendorMetadata } from "@/modules/metadata"
import { readVendorHeader } from "@/modules/workspace"

/** The document title of this page. */
export const generateMetadata = (): Metadata => vendorMetadata("dynamics365")

/** The route's page slot. */
const Page = async (): Promise<ReactElement> => <VendorSetupPage header={await readVendorHeader("dynamics365")} />

export default Page
