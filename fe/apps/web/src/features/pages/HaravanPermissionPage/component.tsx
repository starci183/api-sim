import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface HaravanPermissionPageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link HaravanPermissionPageBase}. */
export type HaravanPermissionPageBaseProps = { readonly props: HaravanPermissionPageView }

/** This vendor's permission page: the card is the whole page. */
export const HaravanPermissionPageBase = ({ props }: HaravanPermissionPageBaseProps): ReactElement => (
    <ConsentCard vendor="haravan" requestId={props.requestId} />
)
