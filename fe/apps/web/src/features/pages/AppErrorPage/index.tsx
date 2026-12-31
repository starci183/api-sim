import type { ReactElement } from "react"
import { useTranslations } from "next-intl"
import { ErrorNotice } from "@/components/composites/ErrorNotice"
import { StatePane } from "@/components/frames/StatePane"
import { APP_ROUTES, navigation } from "@/modules/routes"

/** The public props of the locale error page: the boundary hands it the retry. */
type AppErrorPageProps = {
    readonly onRetry: () => void
    /** The page failed inside the tool's frame: the notice stands in the white pane. */
    readonly isInFrame?: boolean
}

/** A render failure shows the page-level notice instead of a blank page; on the overview itself the way back draws the page again. */
export const AppErrorPage = (props: AppErrorPageProps): ReactElement => {
    const t = useTranslations("app.errors")
    const pathname = navigation.usePathname()
    const notice = (
        <ErrorNotice
            message={t("message")}
            homeLabel={t("home")}
            homeHref={APP_ROUTES.overview}
            onRetry={pathname === APP_ROUTES.overview ? props.onRetry : undefined}
        />
    )
    return props.isInFrame === true ? <StatePane label={t("message")}>{notice}</StatePane> : notice
}
