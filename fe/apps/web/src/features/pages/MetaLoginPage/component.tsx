import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface MetaLoginPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link MetaLoginPageBase}. */
export type MetaLoginPageBaseProps = { readonly props: MetaLoginPageView }

/** This vendor's permission page: the card is the whole page. */
export const MetaLoginPageBase = ({ props }: MetaLoginPageBaseProps): ReactElement => (
    <ConsentCard vendor="meta" requestId={props.requestId} />
)
