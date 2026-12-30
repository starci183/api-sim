import { HaravanPermissionPage } from "@/features/pages/HaravanPermissionPage"

/** The document title of this page. */
export { haravanPermissionPageMetadata as generateMetadata } from "@/features/pages/HaravanPermissionPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <HaravanPermissionPage searchParams={props.searchParams} />

export default Page
