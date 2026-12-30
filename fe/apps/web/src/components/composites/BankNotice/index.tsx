import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_NOTICE } from "./classNames"

/** What the notice is drawn from. */
type BankNoticeProps = { readonly view: BankView; readonly on: BankActions }

/** The sheet that says plainly that what was pressed is not played. */
export const BankNotice = (props: BankNoticeProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <output className={BANK_NOTICE.sheet}>
            <span className={BANK_NOTICE.grip} aria-hidden="true" />
            <b>{props.view.words.notPlayed}</b>
            <button type="button" className={BANK_NOTICE.close} onClick={props.on.closeNotice}>
                {props.view.words.close}
            </button>
        </output>
    </Fragment>
)
