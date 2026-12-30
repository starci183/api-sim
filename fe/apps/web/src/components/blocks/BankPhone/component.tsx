import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankPad } from "@/components/composites/BankPad"
import { BankBar } from "@/components/composites/BankBar"
import { BankHeader } from "@/components/composites/BankHeader"
import { BankNotice } from "@/components/composites/BankNotice"
import { BankTopBar } from "@/components/composites/BankTopBar"
import { BankPush } from "@/components/composites/BankPush"
import { IosPhone } from "@/components/frames/IosPhone"
import type { BankActions, BankPhoneView } from "@/modules/types"
import { BANK_PHONE } from "./classNames"
import { Screen, Sheet } from "./screens"
import "./bank-phone.fragment.css"
import "./bank-own.fragment.css"
import "./bank-vietcombank.fragment.css"
import "./bank-vietinbank.fragment.css"
import "./bank-momo.fragment.css"
import "./bank-cake.fragment.css"
import "./bank-mbbank.fragment.css"
import "./bank-techcombank.fragment.css"
import "./bank-tpbank.fragment.css"
import "./bank-vpbank.fragment.css"
import "./bank-acb.fragment.css"
import "./bank-bidv.fragment.css"

/** Props for {@link BankPhoneBase}. */
export type BankPhoneBaseProps = { readonly props: BankPhoneView; readonly on: BankActions }

const BankPhoneFace = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <IosPhone
            screen={props.screen}
            tone={props.stage === "scan" ? "dark" : "light"}
            ink={
                props.theme.isPaleTop &&
                props.stage !== "scan" &&
                !(props.theme.isDarkReceipt === true && props.stage === "receipt") &&
                !(props.theme.head === "picture" && props.stage === "home")
                    ? "dark"
                    : undefined
            }
        >
            <div
                className={`${BANK_PHONE.root} bank-${props.theme.id}${props.theme.flow.top === undefined ? "" : " bank-own"}`}
                data-bank={props.theme.id}
                data-stage={props.stage}
            >
                {props.theme.flow.top === undefined || props.stage === "receipt" ? (
                    <BankHeader view={props} on={on} step={props.stage} />
                ) : (
                    <BankTopBar view={props} on={on} step={props.stage} />
                )}
                <div key={props.stage} className={BANK_PHONE.body}>
                    <Screen props={props} on={on} />
                </div>
                {props.stage === "home" ? <BankBar view={props} on={on} /> : null}
                {props.stage === "receipt" && props.receipt !== undefined ? (
                    <BankPush view={props} receipt={props.receipt} />
                ) : null}
                {props.stage === "form" && props.isPadUp ? <BankPad view={props} on={on} /> : null}
                {(props.stage === "form" || props.stage === "receiver") && props.sheet !== undefined ? (
                    <Sheet props={props} on={on} />
                ) : null}
                {props.isNoticeShown ? <BankNotice view={props} on={on} /> : null}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the bank app of the customer who pays a shop, in the look of the bank they use. */
export const BankPhoneBase = (props: BankPhoneBaseProps): ReactElement => <BankPhoneFace {...props} />
