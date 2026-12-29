import { TravelokaPage } from "@/features/pages/TravelokaPage"

/** The document title of this page. */
export { travelokaPageMetadata as generateMetadata } from "@/features/pages/TravelokaPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <TravelokaPage searchParams={props.searchParams} />

export default Page
