import type { Metadata } from "next"
import { VendorPreviewPage, vendorPreviewMetadata } from "@/features/pages/VendorPreviewPage"

/** The document title of this page. */
export const generateMetadata = (): Metadata => vendorPreviewMetadata("misa")

/** The route's page slot. */
const Page = () => <VendorPreviewPage screen="misa" />

export default Page
