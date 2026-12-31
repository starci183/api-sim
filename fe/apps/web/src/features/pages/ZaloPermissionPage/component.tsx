import { Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface ZaloPermissionPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link ZaloPermissionPageBase}. */
export type ZaloPermissionPageBaseProps = { readonly props: ZaloPermissionPageView }

/** This vendor's permission page: the card is the whole page, so the page adds no band and no box of its own. */
export const ZaloPermissionPageBase = ({ props }: ZaloPermissionPageBaseProps): ReactElement => (
    <Page chrome="document">
        <ConsentCard vendor="zalo" requestId={props.requestId} />
    </Page>
)
