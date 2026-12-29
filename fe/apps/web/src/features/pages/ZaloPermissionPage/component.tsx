import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface ZaloPermissionPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link ZaloPermissionPageBase}. */
export type ZaloPermissionPageBaseProps = { readonly props: ZaloPermissionPageView }

/** This vendor's permission page: the card is the whole page. */
export const ZaloPermissionPageBase = ({ props }: ZaloPermissionPageBaseProps): ReactElement => (
    <ConsentCard vendor="zalo" requestId={props.requestId} />
)
