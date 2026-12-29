import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface SapoPermissionPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link SapoPermissionPageBase}. */
export type SapoPermissionPageBaseProps = { readonly props: SapoPermissionPageView }

/** This vendor's permission page: the card is the whole page. */
export const SapoPermissionPageBase = ({ props }: SapoPermissionPageBaseProps): ReactElement => (
    <ConsentCard vendor="sapo" requestId={props.requestId} />
)
