import { Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface SapoPermissionPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link SapoPermissionPageBase}. */
export type SapoPermissionPageBaseProps = { readonly props: SapoPermissionPageView }

/** This vendor's permission page: the card is the whole page, so the page adds no band and no box of its own. */
export const SapoPermissionPageBase = ({ props }: SapoPermissionPageBaseProps): ReactElement => (
    <Page chrome="document">
        <ConsentCard vendor="sapo" requestId={props.requestId} />
    </Page>
)
