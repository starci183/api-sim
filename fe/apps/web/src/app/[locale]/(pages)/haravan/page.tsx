import type { Metadata } from "next"
import { setupMetadata, VendorSetupPage } from "@/features/pages/VendorSetupPage"

/** The document title of this page. */
export const generateMetadata = (): Metadata => setupMetadata("haravan")

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <VendorSetupPage vendor="haravan" searchParams={props.searchParams} />

export default Page
