import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankAim } from "@/components/leaves/BankAim"
import { BankCode } from "@/components/leaves/BankCode"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { BANK_ZOOM } from "./classNames"

/** What the camera is drawn from. */
type BankZoomProps = { readonly view: BankView; readonly on: BankActions }

/** What one button at the foot is drawn from. */
type SideProps = { readonly act: BankAct; readonly name: string; readonly press: () => void }

const Side = (props: SideProps): ReactElement => (
    <button type="button" className={BANK_ZOOM.side} onClick={props.press}>
        <PhoneGlyph name={`bank-act/${props.act}`} />
        {props.name}
    </button>
)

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
            <BankAim
                frame={BANK_ZOOM.frame}
                label={props.view.words.useCode}
                onPress={props.on.useScanned}
                code={<BankCode size={props.view.codeSize} path={props.view.codePath} on="camera" />}
            />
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
                    <Side key={act} act={act} name={name} press={press} />
                ))}
            </span>
        </Fragment>
    )
}
