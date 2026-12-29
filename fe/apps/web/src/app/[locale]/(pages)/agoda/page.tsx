import { AgodaPage } from "@/features/pages/AgodaPage"

/** The document title of this page. */
export { agodaPageMetadata as generateMetadata } from "@/features/pages/AgodaPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <AgodaPage searchParams={props.searchParams} />

export default Page
