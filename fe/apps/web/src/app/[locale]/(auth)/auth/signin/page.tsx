import { AppHomePage } from "@/features/pages/AppHomePage"
import type { SearchParams } from "@/modules/workspace"

/** The document title of this page. */
export { appHomeMetadata as generateMetadata } from "@/features/pages/AppHomePage"

type PageProps = { readonly searchParams: SearchParams }

/** The sign-in page slot. */
const Page = (props: PageProps) => <AppHomePage searchParams={props.searchParams} />

export default Page
