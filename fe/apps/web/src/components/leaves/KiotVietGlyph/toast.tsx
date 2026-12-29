import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV_GLYPH } from "./classNames"

/** What the line says, empty for no line, and how it looks. */
type KiotVietToastProps = { readonly message: string; readonly tone: "done" | "note" }

/** The short line over the bottom of a screen. */
export const KiotVietToast = (props: KiotVietToastProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        {props.message === "" ? null : (
            <output className={KV_GLYPH.toast} data-tone={props.tone}>
                {props.message}
            </output>
        )}
    </Fragment>
)
