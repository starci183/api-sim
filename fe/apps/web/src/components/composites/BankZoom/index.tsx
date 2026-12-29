import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankCode } from "@/components/leaves/BankCode"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_ZOOM } from "./classNames"

/** What the camera is drawn from. */
type BankZoomProps = { readonly view: BankView; readonly on: BankActions }

/** The camera with its zoom, the person's own code and the row of its places; pressing the code reads it. */
export const BankZoom = (props: BankZoomProps): ReactElement => {
    // the picture picker reads the shop's code, the rest is what the bank calls its own places
    const sides = props.view.theme.scanRow.map((act) => ({
        act,
        name: props.view.words.acts[act],
        press: act === "pick" ? props.on.useScanned : () => props.on.act(act),
    }))
    return (
        <Fragment reason="external: a bank app">
            <p className={BANK_ZOOM.marks}>{props.view.words.nets}</p>
            <button
                type="button"
                className={BANK_ZOOM.frame}
                aria-label={props.view.words.useCode}
                onClick={props.on.useScanned}
            >
                <BankCode size={props.view.codeSize} path={props.view.codePath} on="camera" />
            </button>
            <button type="button" className={BANK_ZOOM.mine} onClick={() => props.on.act("myQr")}>
                <PhoneGlyph name="bank/scan" />
                {props.view.words.myQr}
            </button>
            <span className={BANK_ZOOM.slider} aria-hidden="true">
                <PhoneGlyph name="bank/minus" />
                <span />
                <PhoneGlyph name="bank/plus" />
            </span>
            <span className={BANK_ZOOM.sides}>
                {sides.map(({ act, name, press }) => (
                    <button key={act} type="button" className={BANK_ZOOM.side} onClick={press}>
                        <PhoneGlyph name={`bank-act/${act}`} />
                        {name}
                    </button>
                ))}
            </span>
        </Fragment>
    )
}
