import { BookingPage } from "@/features/pages/BookingPage"

/** The document title of this page. */
export { bookingPageMetadata as generateMetadata } from "@/features/pages/BookingPage"

/** What the address carries. */
type PageProps = { readonly searchParams: Promise<Record<string, string | ReadonlyArray<string> | undefined>> }

/** The route's page slot. */
const Page = (props: PageProps) => <BookingPage searchParams={props.searchParams} />

export default Page
