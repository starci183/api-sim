import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled, kiotvietOf } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"

/** What KiotVietDialog is given. */
type KiotVietDialogProps = DeskSkinProps

/** The yes a job that takes something away waits for, over the record it was pressed on. */
export const KiotVietDialog = (props: KiotVietDialogProps): ReactElement => {
    const state = kiotvietOf(props.props.desk)
    const { row, job, isPending } = props.props
    if (state === null || row === null || job === null) return <div className={KV.app} />
    const { words } = state
    const isCancel = job.id === "cancel"
    const title = filled(words, isCancel ? "cancelQuestionTitle" : "deleteQuestionTitle")
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                <KiotVietBar title={row.title} />
                <div className={KV.body} />
                <div className={KV.veil} />
                <div className={KV.dialog} role="alertdialog" aria-label={title}>
                    <div className={KV.pairs}>
                        <strong>{title}</strong>
                        <button type="button" aria-label={filled(words, "close")} onClick={props.on.back}>
                            <KiotVietGlyph name="close" />
                        </button>
                    </div>
                    <span>{filled(words, isCancel ? "cancelQuestion" : "deleteQuestion", row.title)}</span>
                    {isCancel ? (
                        <span>
                            <input type="checkbox" checked disabled readOnly /> {filled(words, "cancelReceipt")}
                        </span>
                    ) : null}
                    <div className={KV.buttons}>
                        <button type="button" className={KV.button} data-look="grey" onClick={props.on.back}>
                            {filled(words, "back")}
                        </button>
                        <button
                            type="button"
                            className={KV.button}
                            data-look="danger"
                            disabled={isPending}
                            onClick={props.on.confirm}
                        >
                            {filled(words, "delete")}
                        </button>
                    </div>
                </div>
            </div>
        </Fragment>
    )
}
