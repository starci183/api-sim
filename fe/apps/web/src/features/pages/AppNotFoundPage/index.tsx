import type { ReactElement } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { MissingNotice } from "@/components/blocks/MissingNotice"
import { StatePane } from "@/components/frames/StatePane"
import { simMetadata } from "@/modules/metadata"

/** The document title of the not-found page, from the catalog of the requested locale. */
export const appNotFoundMetadata = async (): Promise<Metadata> => {
    const t = await getTranslations("app.notFound")
    return simMetadata(t("title"))
}

/** Whether the missing page was asked for inside the tool's frame. */
type AppNotFoundPageProps = { readonly isInFrame?: boolean }

/** Shown when a route calls `notFound()`: the page-level empty state, its words in the app's locale. */
export const AppNotFoundPage = async (props: AppNotFoundPageProps): Promise<ReactElement> => {
    if (props.isInFrame !== true) return <MissingNotice />
    const t = await getTranslations("app.notFound")
    return (
        <StatePane label={t("title")}>
            <MissingNotice />
        </StatePane>
    )
}
