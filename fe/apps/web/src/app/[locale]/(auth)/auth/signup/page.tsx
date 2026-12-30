import { AppSignupPage } from "@/features/pages/AppSignupPage"
import type { SearchParams } from "@/modules/workspace"

/** The document title of this page. */
export { appSignupMetadata as generateMetadata } from "@/features/pages/AppSignupPage"

type PageProps = { readonly searchParams: SearchParams }

/** The sign-up page slot. */
const Page = (props: PageProps) => <AppSignupPage searchParams={props.searchParams} />

export default Page
