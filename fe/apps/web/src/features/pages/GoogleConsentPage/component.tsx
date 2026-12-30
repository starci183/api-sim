import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface GoogleConsentPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link GoogleConsentPageBase}. */
export type GoogleConsentPageBaseProps = { readonly props: GoogleConsentPageView }

/** This vendor's permission page: the card is the whole page. */
export const GoogleConsentPageBase = ({ props }: GoogleConsentPageBaseProps): ReactElement => (
    <ConsentCard vendor="google" requestId={props.requestId} />
)
