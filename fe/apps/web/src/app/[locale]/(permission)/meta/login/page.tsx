import { MetaLoginPage } from "@/features/pages/MetaLoginPage"

/** The document title of this page. */
export { metaLoginPageMetadata as generateMetadata } from "@/features/pages/MetaLoginPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <MetaLoginPage searchParams={props.searchParams} />

export default Page
