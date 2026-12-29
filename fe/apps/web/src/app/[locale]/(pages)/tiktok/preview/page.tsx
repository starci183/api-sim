import type { Metadata } from "next"
import { VendorPreviewPage, vendorPreviewMetadata } from "@/features/pages/VendorPreviewPage"

/** The document title of this page. */
export const generateMetadata = (): Metadata => vendorPreviewMetadata("tiktok")

/** The route's page slot. */
const Page = () => <VendorPreviewPage screen="tiktok" />

export default Page
