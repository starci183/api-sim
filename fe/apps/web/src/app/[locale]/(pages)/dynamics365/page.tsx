import type { Metadata } from "next"
import { setupMetadata, VendorSetupPage } from "@/features/pages/VendorSetupPage"

/** The document title of this page. */
export const generateMetadata = (): Metadata => setupMetadata("dynamics365")

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <VendorSetupPage vendor="dynamics365" searchParams={props.searchParams} />

export default Page
