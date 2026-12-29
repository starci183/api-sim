import { TelegramPage } from "@/features/pages/TelegramPage"

/** The document title of this page. */
export { telegramPageMetadata as generateMetadata } from "@/features/pages/TelegramPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <TelegramPage searchParams={props.searchParams} />

export default Page
