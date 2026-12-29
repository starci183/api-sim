import { ZaloPage } from "@/features/pages/ZaloPage"

/** The document title of this page. */
export { zaloPageMetadata as generateMetadata } from "@/features/pages/ZaloPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <ZaloPage searchParams={props.searchParams} />

export default Page
