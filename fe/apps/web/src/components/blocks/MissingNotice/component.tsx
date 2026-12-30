import type { ReactElement } from "react"
import { NotFoundNotice } from "@/components/composites/NotFoundNotice"

/** The words of a missing page and the way back that is open to this reader. */
export interface MissingNoticeView {
    readonly message: string
    readonly homeLabel: string
    readonly homeHref: string
}

/** Props for {@link MissingNoticeBase}. */
export type MissingNoticeBaseProps = { readonly props: MissingNoticeView }

const MissingNoticeFace = ({ props }: MissingNoticeBaseProps): ReactElement => <NotFoundNotice {...props} />

/** Draws the missing page without reading the session. */
export const MissingNoticeBase = (props: MissingNoticeBaseProps): ReactElement => <MissingNoticeFace {...props} />
