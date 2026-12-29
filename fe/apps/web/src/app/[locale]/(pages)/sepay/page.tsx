import { SepayPage } from "@/features/pages/SepayPage"

/** The document title of this page. */
export { sepayPageMetadata as generateMetadata } from "@/features/pages/SepayPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <SepayPage searchParams={props.searchParams} />

export default Page
