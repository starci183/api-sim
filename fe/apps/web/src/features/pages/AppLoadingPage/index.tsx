import type { ReactElement } from "react"
import { getTranslations } from "next-intl/server"
import { LoadingNotice } from "@/components/composites/LoadingNotice"
import { StatePane } from "@/components/frames/StatePane"

/** Whether the wait is for a page inside the tool's frame. */
type AppLoadingPageProps = { readonly isInFrame?: boolean }

/** Shown while a route resolves. */
export const AppLoadingPage = async (props: AppLoadingPageProps): Promise<ReactElement> => {
    const t = await getTranslations("app.loading")
    const notice = <LoadingNotice label={t("message")} />
    return props.isInFrame === true ? <StatePane label={t("message")}>{notice}</StatePane> : notice
}
