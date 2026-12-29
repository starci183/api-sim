import { LandingPage } from "@/features/pages/LandingPage"

/** The document title and description of this page. */
export { landingMetadata as generateMetadata } from "@/features/pages/LandingPage"

/** The locale root's page slot: the public page, outside the app's frame. */
const Page = () => <LandingPage />

export default Page
