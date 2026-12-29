import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankCamera } from "@/components/composites/BankCamera"
import { BankDetail } from "@/components/composites/BankDetail"
import { BankLedger } from "@/components/composites/BankLedger"
import { BankPad } from "@/components/composites/BankPad"
import { BankPickForm } from "@/components/composites/BankPickForm"
import { BankReview } from "@/components/composites/BankReview"
import { BankSheet } from "@/components/composites/BankSheet"
import { BankParties } from "@/components/composites/BankParties"
import { BankStaged } from "@/components/composites/BankStaged"
import { BankTabbed } from "@/components/composites/BankTabbed"
import { BankWho } from "@/components/composites/BankWho"
import { BankZoom } from "@/components/composites/BankZoom"
import { BankBanner } from "@/components/composites/BankBanner"
import { BankEntrance } from "@/components/composites/BankEntrance"
import { BankLens } from "@/components/composites/BankLens"
import { BankSafe } from "@/components/composites/BankSafe"
import { BankDestinations } from "@/components/composites/BankDestinations"
import { BankFloating } from "@/components/composites/BankFloating"
import { BankSummary } from "@/components/composites/BankSummary"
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

/* Which part draws a screen is the bank's own choice, kept in its data. */
const CAMERAS = { frame: BankScan, camera: BankCamera, zoom: BankZoom, lens: BankLens }
const ORDERS = {
    filled: BankForm,
    picked: BankPickForm,
    staged: BankStaged,
    banner: BankBanner,
    floating: BankFloating,
}
const CHECKS = { cards: BankCheck, rows: BankReview, parties: BankParties, sheet: BankSafe, summary: BankSummary }
const RECEIVERS = {
    filled: BankReceivers,
    picked: BankReceivers,
    staged: BankReceivers,
    banner: BankEntrance,
    floating: BankDestinations,
}
const HISTORIES = { account: BankLedger, tabbed: BankTabbed }

const Screen = ({ props, on }: BankPhoneBaseProps): ReactElement => {
    if (props.stage === "loading") return <output className={BANK_PHONE.muted}>{props.words.loading}</output>
    const { flow } = props.theme
    const Camera = CAMERAS[flow.scan]
    const Order = ORDERS[flow.form]
    const Check = CHECKS[flow.check]
    if (props.stage === "scan") return <Camera view={props} on={on} />
    if (props.stage === "receiver") return <BankWho view={props} on={on} />
    if (props.stage === "receivers") {
        const Receivers = RECEIVERS[flow.form]
        return <Receivers view={props} on={on} />
    }
    if (props.stage === "form") return <Order view={props} on={on} />
    if (props.stage === "confirm") return <Check view={props} on={on} />
    if (props.stage === "detail" && props.detail !== undefined) return <BankDetail view={props} line={props.detail} />
    if (props.stage === "history") {
        if (flow.history === "list")
            return <BankLines lines={props.history} empty={props.words.noHistory} words={props.words.simulated} />
        const History = HISTORIES[flow.history]
        return <History view={props} on={on} />
    }
    if (props.stage === "receipt" && props.receipt !== undefined)
        return <BankDone view={props} on={on} receipt={props.receipt} />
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
            ink={
                props.theme.isPaleTop &&
                props.stage !== "scan" &&
                !(props.theme.head === "picture" && props.stage === "home")
                    ? "dark"
                    : undefined
            }
        >
            <div
                className={`${BANK_PHONE.root} bank-${props.theme.id}`}
                data-bank={props.theme.id}
                data-stage={props.stage}
            >
                <BankHeader view={props} on={on} step={props.stage} />
                <div key={props.stage} className={BANK_PHONE.body}>
                    <Screen props={props} on={on} />
                </div>
                {props.stage === "home" ? <BankBar view={props} on={on} /> : null}
                {props.stage === "receipt" && props.receipt !== undefined ? (
                    <BankPush view={props} receipt={props.receipt} />
                ) : null}
                {props.stage === "form" && props.isPadUp ? <BankPad view={props} on={on} /> : null}
                {(props.stage === "form" || props.stage === "receiver") && props.sheet !== undefined ? (
                    <BankSheet view={props} on={on} />
                ) : null}
                {props.isNoticeShown ? <BankNotice view={props} on={on} /> : null}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the bank app of the customer who pays a shop, in the look of the bank they use. */
export const BankPhoneBase = (props: BankPhoneBaseProps): ReactElement => <BankPhoneFace {...props} />
