import { TikTokPage } from "@/features/pages/TikTokPage"

/** The document title of this page. */
export { tikTokPageMetadata as generateMetadata } from "@/features/pages/TikTokPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <TikTokPage searchParams={props.searchParams} />

export default Page
