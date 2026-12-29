import { AppNotFoundPage } from "@/features/pages/AppNotFoundPage"

/** The auth group's not-found boundary slot: the same page as the locale's, so no group falls through to another look (R447). */
const NotFound = () => <AppNotFoundPage />

export default NotFound
