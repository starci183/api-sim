import { GoogleConsentPage } from "@/features/pages/GoogleConsentPage"

/** The document title of this page. */
export { googleConsentPageMetadata as generateMetadata } from "@/features/pages/GoogleConsentPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <GoogleConsentPage searchParams={props.searchParams} />

export default Page
