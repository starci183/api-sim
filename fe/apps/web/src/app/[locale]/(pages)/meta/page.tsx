import { VendorSetupPage } from "@/features/pages/VendorSetupPage"

/** The document title of this page. */
export { metaSetupMetadata as generateMetadata } from "@/features/pages/VendorSetupPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <VendorSetupPage vendor="meta" searchParams={props.searchParams} />

export default Page
