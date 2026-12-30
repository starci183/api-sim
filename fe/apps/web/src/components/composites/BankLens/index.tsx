import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankAim } from "@/components/leaves/BankAim"
import { BankCode } from "@/components/leaves/BankCode"
import { BankTabs } from "@/components/leaves/BankTabs"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_LENS } from "./classNames"

/** What the camera is drawn from. */
type BankLensProps = { readonly view: BankView; readonly on: BankActions }

/** The camera as it is, four corners for the code, two round buttons at the side and the tabs at the foot. */
export const BankLens = (props: BankLensProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <p className={BANK_LENS.banner}>{props.view.words.scanBanner}</p>
        <BankAim
            frame={BANK_LENS.frame}
            label={props.view.words.useCode}
            onPress={props.on.useScanned}
            code={<BankCode size={props.view.codeSize} path={props.view.codePath} on="camera" />}
        />
        <span className={BANK_LENS.sides}>
            <button type="button" className={BANK_LENS.side} onClick={() => props.on.act("more")}>
                <PhoneGlyph name="bank/gear" />
                {props.view.words.advanced}
            </button>
            <button type="button" className={BANK_LENS.side} onClick={props.on.useScanned}>
                <PhoneGlyph name="bank-act/pick" />
                {props.view.words.pickImage}
            </button>
        </span>
        <BankTabs
            names={[props.view.words.payQr, props.view.words.scanTab, props.view.words.receiveQrTab]}
            at={1}
            look="lens"
            onOther={() => props.on.act("more")}
        />
    </Fragment>
)
