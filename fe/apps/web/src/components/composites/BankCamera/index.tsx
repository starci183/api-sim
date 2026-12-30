import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankCode } from "@/components/leaves/BankCode"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { BANK_CAMERA } from "./classNames"

/** What the camera is drawn from. */
type BankCameraProps = { readonly view: BankView; readonly on: BankActions }

/** The camera over the shop's own code: pressing the code reads it. */
export const BankCamera = (props: BankCameraProps): ReactElement => {
    const chips: ReadonlyArray<readonly [BankAct, string]> = [
        ["more", props.view.words.country],
        ["gift", ""],
        ["places", ""],
    ]
    // the picture picker reads the shop's code, the rest is what the bank calls its own places
    const sides = props.view.theme.scanRow.map((act) => ({
        act,
        name: act === "myQr" ? props.view.words.receiveQr : props.view.words.acts[act],
        press: act === "pick" ? props.on.useScanned : () => props.on.act(act),
    }))
    return (
        <Fragment reason="external: a bank app">
            <b className={BANK_CAMERA.mark}>{props.view.words.wordmark}</b>
            <p className={BANK_CAMERA.help}>{props.view.words.atmHelp}</p>
            <button
                type="button"
                className={BANK_CAMERA.frame}
                aria-label={props.view.words.useCode}
                onClick={props.on.useScanned}
            >
                <BankCode size={props.view.codeSize} path={props.view.codePath} on="camera" />
                <span className={BANK_CAMERA.line} aria-hidden="true" />
            </button>
            <p className={BANK_CAMERA.nets}>{props.view.words.nets}</p>
            <span className={BANK_CAMERA.chips}>
                {chips.map(([act, name]) => (
                    <button
                        key={act}
                        type="button"
                        className={BANK_CAMERA.chip}
                        aria-label={name === "" ? props.view.words.acts[act] : undefined}
                        onClick={() => props.on.act(act)}
                    >
                        {name === "" ? <PhoneGlyph name={`bank-act/${act}`} /> : name}
                    </button>
                ))}
            </span>
            <span className={BANK_CAMERA.sides}>
                {sides.map(({ act, name, press }) => (
                    <button key={act} type="button" className={BANK_CAMERA.side} onClick={press}>
                        <PhoneGlyph name={`bank-act/${act}`} />
                        {name}
                    </button>
                ))}
            </span>
        </Fragment>
    )
}
