import { DynamicsPage } from "@/features/pages/DynamicsPage"

/** The document title of this page. */
export { dynamicsPageMetadata as generateMetadata } from "@/features/pages/DynamicsPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <DynamicsPage searchParams={props.searchParams} />

export default Page
