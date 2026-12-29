import { KeyVendorPage } from "@/features/pages/KeyVendorPage"

/** The document title of this page. */
export { iposPageMetadata as generateMetadata } from "@/features/pages/KeyVendorPage"

/** The route's page slot. */
const Page = () => <KeyVendorPage vendor="ipos" />

export default Page
