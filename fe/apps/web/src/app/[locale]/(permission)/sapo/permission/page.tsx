import { SapoPermissionPage } from "@/features/pages/SapoPermissionPage"

/** The document title of this page. */
export { sapoPermissionPageMetadata as generateMetadata } from "@/features/pages/SapoPermissionPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <SapoPermissionPage searchParams={props.searchParams} />

export default Page
