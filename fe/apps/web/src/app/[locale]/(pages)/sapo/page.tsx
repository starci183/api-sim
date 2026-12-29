import { SapoPage } from "@/features/pages/SapoPage"

/** The document title of this page. */
export { sapoPageMetadata as generateMetadata } from "@/features/pages/SapoPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <SapoPage searchParams={props.searchParams} />

export default Page
