import { TripPage } from "@/features/pages/TripPage"

/** The document title of this page. */
export { tripPageMetadata as generateMetadata } from "@/features/pages/TripPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <TripPage searchParams={props.searchParams} />

export default Page
