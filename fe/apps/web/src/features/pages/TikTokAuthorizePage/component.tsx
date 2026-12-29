import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface TikTokAuthorizePageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link TikTokAuthorizePageBase}. */
export type TikTokAuthorizePageBaseProps = { readonly props: TikTokAuthorizePageView }

/** This vendor's permission page: the card is the whole page. */
export const TikTokAuthorizePageBase = ({ props }: TikTokAuthorizePageBaseProps): ReactElement => (
    <ConsentCard vendor="tiktok" requestId={props.requestId} />
)
