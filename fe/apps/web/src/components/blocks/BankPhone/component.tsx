import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankBar } from "@/components/composites/BankBar"
import { BankCheck } from "@/components/composites/BankCheck"
import { BankDone } from "@/components/composites/BankDone"
import { BankForm } from "@/components/composites/BankForm"
import { BankHeader } from "@/components/composites/BankHeader"
import { BankHome } from "@/components/composites/BankHome"
import { BankLines } from "@/components/composites/BankLines"
import { BankPush } from "@/components/composites/BankPush"
import { BankScan } from "@/components/composites/BankScan"
import { IosPhone } from "@/components/frames/IosPhone"
import type { BankActions, BankPhoneView } from "@/modules/types"
import { BANK_PHONE } from "./classNames"
import "./bank-phone.fragment.css"

/** Props for {@link BankPhoneBase}. */
export type BankPhoneBaseProps = { readonly props: BankPhoneView; readonly on: BankActions }

const Screen = ({ props, on }: BankPhoneBaseProps): ReactElement => {
    if (props.stage === "loading") return <output className={BANK_PHONE.muted}>{props.words.loading}</output>
    if (props.stage === "scan") return <BankScan view={props} on={on} />
    if (props.stage === "form") return <BankForm view={props} on={on} />
    if (props.stage === "confirm") return <BankCheck view={props} on={on} />
    if (props.stage === "receipt" && props.receipt !== undefined)
        return <BankDone view={props} on={on} receipt={props.receipt} />
    if (props.stage === "history")
        return (
            <BankLines
                title={props.words.history}
                lines={props.history}
                empty={props.words.noHistory}
                words={props.words.simulated}
            />
        )
    return (
        <>
            <BankHome view={props} on={on} />
            <BankLines
                title={props.words.recent}
                lines={props.history.slice(0, 2)}
                empty={props.words.noHistory}
                words={props.words.simulated}
                banner={props.words.banner}
            />
        </>
    )
}

const BankPhoneFace = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <IosPhone
            screen={props.screen}
            tone={props.stage === "scan" ? "dark" : "light"}
            ink={props.theme.isPaleTop && props.stage !== "scan" ? "dark" : undefined}
        >
            <div className={BANK_PHONE.root} data-bank={props.theme.id} data-stage={props.stage}>
                <BankHeader view={props} on={on} step={props.stage} />
                <div className={BANK_PHONE.body}>
                    <Screen props={props} on={on} />
                </div>
                {props.stage === "home" ? <BankBar view={props} on={on} /> : null}
                {props.stage === "receipt" && props.receipt !== undefined ? (
                    <BankPush view={props} receipt={props.receipt} />
                ) : null}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the bank app of the customer who pays a shop, in the colours of the bank they use. */
export const BankPhoneBase = (props: BankPhoneBaseProps): ReactElement => <BankPhoneFace {...props} />
