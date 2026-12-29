import { ProfilesPage } from "@/features/pages/ProfilesPage"

/** The document title of this page. */
export { profilesMetadata as generateMetadata } from "@/features/pages/ProfilesPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <ProfilesPage searchParams={props.searchParams} />

export default Page
