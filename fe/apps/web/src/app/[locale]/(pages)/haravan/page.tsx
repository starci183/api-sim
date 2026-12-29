import { HaravanPage } from "@/features/pages/HaravanPage"

/** The document title of this page. */
export { haravanPageMetadata as generateMetadata } from "@/features/pages/HaravanPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <HaravanPage searchParams={props.searchParams} />

export default Page
