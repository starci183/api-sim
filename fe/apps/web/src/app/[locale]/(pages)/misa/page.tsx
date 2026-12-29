import { MisaPage } from "@/features/pages/MisaPage"

/** The document title of this page. */
export { misaPageMetadata as generateMetadata } from "@/features/pages/MisaPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <MisaPage searchParams={props.searchParams} />

export default Page
