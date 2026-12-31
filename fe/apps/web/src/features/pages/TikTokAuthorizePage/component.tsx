import { Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ConsentCard } from "@/components/blocks/ConsentCard"

/** What the page is handed. */
export interface TikTokAuthorizePageView {
    /** The `?request=` of the address; an empty string when it has none. */
    readonly requestId: string
}

/** Props for {@link TikTokAuthorizePageBase}. */
export type TikTokAuthorizePageBaseProps = { readonly props: TikTokAuthorizePageView }

/** This vendor's permission page: the card is the whole page, so the page adds no band and no box of its own. */
export const TikTokAuthorizePageBase = ({ props }: TikTokAuthorizePageBaseProps): ReactElement => (
    <Page chrome="document">
        <ConsentCard vendor="tiktok" requestId={props.requestId} />
    </Page>
)
