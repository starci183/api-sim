import { Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { McpConnect } from "@/components/blocks/McpConnect"

/** What the page's head says. */
export interface ConnectPageView {
    readonly title: string
}

/** Props for {@link ConnectPageBase}. */
export type ConnectPageBaseProps = { readonly props: ConnectPageView }

/** The keys and the setup of the assistant under the page's title, in one reading column. */
export const ConnectPageBase = ({ props }: ConnectPageBaseProps): ReactElement => (
    <Page header={{ title: props.title, breadcrumbs: "root" }} measure="narrow">
        <McpConnect />
    </Page>
)
