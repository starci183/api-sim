import { MetaPage } from "@/features/pages/MetaPage"

/** The document title of this page. */
export { metaPageMetadata as generateMetadata } from "@/features/pages/MetaPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <MetaPage searchParams={props.searchParams} />

export default Page
