import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV } from "./classNames"

/** What the line says, empty for no line; `none` is a list without a result, the others stand over the bottom. */
type KiotVietNoticeProps = { readonly message: string; readonly tone: "done" | "note" | "none" }

/** A short line the app says. */
export const KiotVietNotice = (props: KiotVietNoticeProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        {props.message === "" ? null : (
            <output
                className={props.tone === "none" ? KV.none : KV.toast}
                data-tone={props.tone === "none" ? undefined : props.tone}
            >
                {props.message}
            </output>
        )}
    </Fragment>
)
