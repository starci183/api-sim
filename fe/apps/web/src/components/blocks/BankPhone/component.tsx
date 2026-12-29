import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankActs } from "@/components/composites/BankActs"
import { BankBar } from "@/components/composites/BankBar"
import { BankCheck } from "@/components/composites/BankCheck"
import { BankDone } from "@/components/composites/BankDone"
import { BankForm } from "@/components/composites/BankForm"
import { BankHeader } from "@/components/composites/BankHeader"
import { BankHome } from "@/components/composites/BankHome"
import { BankLines } from "@/components/composites/BankLines"
import { BankNotice } from "@/components/composites/BankNotice"
import { BankPush } from "@/components/composites/BankPush"
import { BankReceivers } from "@/components/composites/BankReceivers"
import { BankScan } from "@/components/composites/BankScan"
import { IosPhone } from "@/components/frames/IosPhone"
import type { BankActions, BankPhoneView, BankSection } from "@/modules/types"
import { BANK_PHONE } from "./classNames"
import "./bank-phone.fragment.css"

/** Props for {@link BankPhoneBase}. */
export type BankPhoneBaseProps = { readonly props: BankPhoneView; readonly on: BankActions }

/** One part of the home, in the place the bank gives it. */
type SectionProps = BankPhoneBaseProps & { readonly section: BankSection }

const Section = ({ props, on, section }: SectionProps): ReactElement => {
    if (section === "recent")
        return (
            <BankLines
                title={props.words.recent}
                onOpen={() => on.act("history")}
                lines={props.history.slice(0, 2)}
                empty={props.words.noHistory}
                words={props.words.simulated}
                banner={props.words.banner}
            />
        )
    if (section === "shortcuts" || section === "pills" || section === "search" || section === "grid")
        return <BankActs view={props} on={on} section={section} />
    return <BankHome view={props} on={on} section={section} />
}

const Screen = ({ props, on }: BankPhoneBaseProps): ReactElement => {
    if (props.stage === "loading") return <output className={BANK_PHONE.muted}>{props.words.loading}</output>
    if (props.stage === "scan") return <BankScan view={props} on={on} />
    if (props.stage === "receivers") return <BankReceivers view={props} on={on} />
    if (props.stage === "form") return <BankForm view={props} on={on} />
    if (props.stage === "confirm") return <BankCheck view={props} on={on} />
    if (props.stage === "receipt" && props.receipt !== undefined)
        return <BankDone view={props} on={on} receipt={props.receipt} />
    if (props.stage === "history")
        return <BankLines lines={props.history} empty={props.words.noHistory} words={props.words.simulated} />
    return (
        <div className={BANK_PHONE.home}>
            {props.theme.sections.map((section) => (
                <Section key={section} props={props} on={on} section={section} />
            ))}
        </div>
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
                <div key={props.stage} className={BANK_PHONE.body}>
                    <Screen props={props} on={on} />
                </div>
                {props.stage === "home" ? <BankBar view={props} on={on} /> : null}
                {props.stage === "receipt" && props.receipt !== undefined ? (
                    <BankPush view={props} receipt={props.receipt} />
                ) : null}
                {props.isNoticeShown ? <BankNotice view={props} on={on} /> : null}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the bank app of the customer who pays a shop, in the look of the bank they use. */
export const BankPhoneBase = (props: BankPhoneBaseProps): ReactElement => <BankPhoneFace {...props} />
