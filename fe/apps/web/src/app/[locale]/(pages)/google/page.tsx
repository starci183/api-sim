import { GooglePage } from "@/features/pages/GooglePage"

/** The document title of this page. */
export { googlePageMetadata as generateMetadata } from "@/features/pages/GooglePage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <GooglePage searchParams={props.searchParams} />

export default Page
