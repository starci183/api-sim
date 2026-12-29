import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_SCAN } from "./classNames"

/** What the camera is drawn from. */
type BankScanProps = { readonly view: BankView; readonly on: BankActions }

/** The camera over the shop's own code. */
export const BankScan = (props: BankScanProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_SCAN.frame}>
            <svg
                className={BANK_SCAN.code}
                viewBox={`0 0 ${props.view.codeSize} ${props.view.codeSize}`}
                aria-hidden="true"
                focusable="false"
            >
                <path d={props.view.codePath} />
            </svg>
        </div>
        <p className={BANK_SCAN.nets}>{props.view.words.nets}</p>
        <p className={BANK_SCAN.nets}>
            {props.view.payee === undefined
                ? props.view.words.scanHint
                : `${props.view.payee.holder} · ${props.view.payee.number}`}
        </p>
        <button type="button" className={BANK_SCAN.main} onClick={props.on.useScanned}>
            {props.view.words.useCode}
        </button>
    </Fragment>
)
