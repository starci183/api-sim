import type { Metadata } from "next"
import { VendorPreviewPage, vendorPreviewMetadata } from "@/features/pages/VendorPreviewPage"

/** The document title of this page. */
export const generateMetadata = (): Metadata => vendorPreviewMetadata("sapo")

/** The route's page slot. */
const Page = () => <VendorPreviewPage screen="sapo" />

export default Page
