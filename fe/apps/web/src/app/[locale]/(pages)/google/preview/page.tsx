import type { Metadata } from "next"
import { VendorPreviewPage, vendorPreviewMetadata } from "@/features/pages/VendorPreviewPage"

/** The document title of this page. */
export const generateMetadata = (): Metadata => vendorPreviewMetadata("google")

/** The route's page slot. */
const Page = () => <VendorPreviewPage screen="google" />

export default Page
