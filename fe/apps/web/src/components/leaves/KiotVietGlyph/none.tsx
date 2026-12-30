import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV_GLYPH } from "./classNames"

/** What a list says when a search finds nothing; an empty message draws nothing. */
type KiotVietNoneProps = { readonly message: string }

/** The line of a list without a result. */
export const KiotVietNone = (props: KiotVietNoneProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        {props.message === "" ? null : <output className={KV_GLYPH.none}>{props.message}</output>}
    </Fragment>
)
