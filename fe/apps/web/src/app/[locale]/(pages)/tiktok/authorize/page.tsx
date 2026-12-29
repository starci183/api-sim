import { TikTokAuthorizePage } from "@/features/pages/TikTokAuthorizePage"

/** The document title of this page. */
export { tikTokAuthorizePageMetadata as generateMetadata } from "@/features/pages/TikTokAuthorizePage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <TikTokAuthorizePage searchParams={props.searchParams} />

export default Page
