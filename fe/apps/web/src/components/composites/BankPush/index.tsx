import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import type { BankLine, BankView } from "@/modules/types"
import { BANK_PUSH } from "./classNames"

/** What the message is drawn from, and the transfer it is about. */
type BankPushProps = { readonly view: BankView; readonly receipt: BankLine }

/** The message of the balance that drops over the screen after the money left. */
export const BankPush = (props: BankPushProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <output key={props.receipt.code} className={BANK_PUSH.push}>
            <span>
                <b>{props.view.theme.name}</b>
                <small>{props.view.words.now}</small>
            </span>
            <b>{props.view.words.change}</b>
            <BankMoney money={props.receipt.amount} words={props.view.words.simulated} />
            <small>
                {props.receipt.holder} · {props.receipt.content} · {props.receipt.code}
            </small>
        </output>
    </Fragment>
)
