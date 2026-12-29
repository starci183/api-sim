import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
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
            {props.view.payee === undefined ? null : `${props.view.payee.holder} · ${props.view.payee.number}`}
        </p>
        <button type="button" className={BANK_SCAN.main} onClick={props.on.useScanned}>
            {props.view.words.useCode}
        </button>
        {props.view.theme.id === "vietcombank" ? (
            <span className={BANK_SCAN.pills}>
                <button type="button" className={BANK_SCAN.pill} onClick={() => props.on.act("gift")}>
                    {props.view.words.acts.gift}
                </button>
                <button type="button" className={BANK_SCAN.pill} onClick={() => props.on.act("myQr")}>
                    {props.view.words.myQr}
                </button>
            </span>
        ) : null}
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
