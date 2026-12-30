import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankCode } from "@/components/leaves/BankCode"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { BANK_SCAN } from "./classNames"

/** What the camera is drawn from. */
type BankScanProps = { readonly view: BankView; readonly on: BankActions }

/** What one thing of the row under the camera is called. */
const nameOf = (act: BankAct, view: BankView): string => {
    if (act === "history") return view.words.transferHistory
    return view.words.acts[act]
}

/** The camera over the shop's own code. */
export const BankScan = (props: BankScanProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <p className={BANK_SCAN.help}>
            {props.view.theme.id === "momo" ? props.view.words.scanBanner : props.view.words.scanName}
            <small>{props.view.words.scanHint}</small>
        </p>
        <div className={BANK_SCAN.frame}>
            <BankCode size={props.view.codeSize} path={props.view.codePath} on="frame" />
        </div>
        <p className={BANK_SCAN.nets}>{props.view.words.nets}</p>
        <p className={BANK_SCAN.nets}>
            {props.view.payee === undefined ? null : `${props.view.payee.holder} · ${props.view.payee.number}`}
        </p>
        <button type="button" className={BANK_SCAN.main} onClick={props.on.useScanned}>
            {props.view.words.useCode}
        </button>
        <span className={BANK_SCAN.sides}>
            {props.view.theme.scanRow.map((act) => (
                <button
                    key={act}
                    type="button"
                    className={BANK_SCAN.side}
                    onClick={() => (act === "pick" ? props.on.useScanned() : props.on.act(act))}
                >
                    <PhoneGlyph name={`bank-act/${act}`} />
                    {nameOf(act, props.view)}
                </button>
            ))}
        </span>
    </Fragment>
)
