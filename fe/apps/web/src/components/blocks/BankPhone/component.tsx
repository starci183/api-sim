import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankBidvBook } from "@/components/composites/BankBidvBook"
import { BankBidvCheck } from "@/components/composites/BankBidvCheck"
import { BankBidvHome } from "@/components/composites/BankBidvHome"
import { BankBidvLine } from "@/components/composites/BankBidvLine"
import { BankBidvOrder } from "@/components/composites/BankBidvOrder"
import { BankLens } from "@/components/composites/BankLens"
import { BankTopBar } from "@/components/composites/BankTopBar"
import { BankCamera } from "@/components/composites/BankCamera"
import { BankDetail } from "@/components/composites/BankDetail"
import { BankLedger } from "@/components/composites/BankLedger"
import { BankPad } from "@/components/composites/BankPad"
import { BankPickForm } from "@/components/composites/BankPickForm"
import { BankReview } from "@/components/composites/BankReview"
import { BankSheet } from "@/components/composites/BankSheet"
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
import type { BankActions, BankId, BankLine, BankPhoneView, BankSection, BankStep } from "@/modules/types"
import { BANK_PHONE } from "./classNames"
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

/** One line opened, and what it is drawn from. */
type OwnLineProps = BankPhoneBaseProps & { readonly line: BankLine }

/** Which bank draws its own screens. */
type OwnProps = BankPhoneBaseProps & { readonly own: OwnBank }

/** The screens of a bank drawn by composites of its own, where the shared ones do not have its shapes. */
type OwnBank = {
    readonly Home: (props: BankPhoneBaseProps) => ReactElement
    readonly Order: (props: BankPhoneBaseProps) => ReactElement
    readonly Check: (props: BankPhoneBaseProps) => ReactElement
    readonly History: (props: BankPhoneBaseProps) => ReactElement
    readonly Line: (props: OwnLineProps) => ReactElement
}

const OWN: Readonly<Partial<Record<BankId, OwnBank>>> = {
    bidv: {
        Home: ({ props, on }) => <BankBidvHome view={props} on={on} />,
        Order: ({ props, on }) => <BankBidvOrder view={props} on={on} />,
        Check: ({ props, on }) => <BankBidvCheck view={props} on={on} />,
        History: ({ props, on }) => <BankBidvBook view={props} on={on} />,
        Line: ({ props, on, line }) => <BankBidvLine view={props} on={on} line={line} />,
    },
}

/** A screen of a bank that draws its own. */
const Own = ({ props, on, own }: OwnProps): ReactElement => {
    const stage: BankStep | "loading" = props.stage
    if (stage === "scan") return <BankLens view={props} on={on} />
    if (stage === "receivers") return <BankReceivers view={props} on={on} />
    if (stage === "form") return <own.Order props={props} on={on} />
    if (stage === "confirm") return <own.Check props={props} on={on} />
    if (stage === "history") return <own.History props={props} on={on} />
    if (stage === "detail" && props.detail !== undefined)
        return (
            <>
                <own.History props={props} on={on} />
                <own.Line props={props} on={on} line={props.detail} />
            </>
        )
    return <own.Home props={props} on={on} />
}

/* Which part draws a screen is the bank's own choice, kept in its data. */
const Camera = ({ props, on }: BankPhoneBaseProps): ReactElement =>
    props.theme.flow.scan === "camera" ? <BankCamera view={props} on={on} /> : <BankScan view={props} on={on} />

const Order = ({ props, on }: BankPhoneBaseProps): ReactElement =>
    props.theme.flow.form === "picked" ? <BankPickForm view={props} on={on} /> : <BankForm view={props} on={on} />

const Check = ({ props, on }: BankPhoneBaseProps): ReactElement =>
    props.theme.flow.check === "rows" ? <BankReview view={props} on={on} /> : <BankCheck view={props} on={on} />

const History = ({ props, on }: BankPhoneBaseProps): ReactElement =>
    props.theme.flow.history === "account" ? (
        <BankLedger view={props} on={on} />
    ) : (
        <BankLines lines={props.history} empty={props.words.noHistory} words={props.words.simulated} />
    )

const Screen = ({ props, on }: BankPhoneBaseProps): ReactElement => {
    if (props.stage === "loading") return <output className={BANK_PHONE.muted}>{props.words.loading}</output>
    const own = OWN[props.theme.id]
    if (own !== undefined && props.stage !== "receipt") return <Own props={props} on={on} own={own} />
    if (props.stage === "scan") return <Camera props={props} on={on} />
    if (props.stage === "receivers") return <BankReceivers view={props} on={on} />
    if (props.stage === "form") return <Order props={props} on={on} />
    if (props.stage === "confirm") return <Check props={props} on={on} />
    if (props.stage === "detail" && props.detail !== undefined) return <BankDetail view={props} line={props.detail} />
    if (props.stage === "history") return <History props={props} on={on} />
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
                !(OWN[props.theme.id] !== undefined && props.stage === "receipt") &&
                !(props.theme.head === "picture" && props.stage === "home")
                    ? "dark"
                    : undefined
            }
        >
            <div
                className={`${BANK_PHONE.root} bank-${props.theme.id}${OWN[props.theme.id] === undefined ? "" : " bank-own"}`}
                data-bank={props.theme.id}
                data-stage={props.stage}
            >
                {OWN[props.theme.id] === undefined || props.stage === "receipt" ? (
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
                {props.stage === "form" && props.sheet !== undefined ? <BankSheet view={props} on={on} /> : null}
                {props.isNoticeShown ? <BankNotice view={props} on={on} /> : null}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the bank app of the customer who pays a shop, in the look of the bank they use. */
export const BankPhoneBase = (props: BankPhoneBaseProps): ReactElement => <BankPhoneFace {...props} />
