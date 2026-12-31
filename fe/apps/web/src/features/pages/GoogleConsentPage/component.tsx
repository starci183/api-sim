import { Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface GoogleConsentPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link GoogleConsentPageBase}. */
export type GoogleConsentPageBaseProps = { readonly props: GoogleConsentPageView }

/** This vendor's permission page: the card is the whole page, so the page adds no band and no box of its own. */
export const GoogleConsentPageBase = ({ props }: GoogleConsentPageBaseProps): ReactElement => (
    <Page chrome="document">
        <ConsentCard vendor="google" requestId={props.requestId} />
    </Page>
)
