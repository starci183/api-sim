import { ZaloPermissionPage } from "@/features/pages/ZaloPermissionPage"

/** The document title of this page. */
export { zaloPermissionPageMetadata as generateMetadata } from "@/features/pages/ZaloPermissionPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <ZaloPermissionPage searchParams={props.searchParams} />

export default Page
