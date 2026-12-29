import { KiotVietPage } from "@/features/pages/KiotVietPage"

/** The document title of this page. */
export { kiotVietPageMetadata as generateMetadata } from "@/features/pages/KiotVietPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <KiotVietPage searchParams={props.searchParams} />

export default Page
