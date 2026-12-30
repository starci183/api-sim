import type { ReactElement } from "react"
import { BankAcbBanks } from "@/components/composites/BankAcbBanks"
import { BankAcbBook } from "@/components/composites/BankAcbBook"
import { BankAcbCheck } from "@/components/composites/BankAcbCheck"
import { BankAcbHome } from "@/components/composites/BankAcbHome"
import { BankAcbLine } from "@/components/composites/BankAcbLine"
import { BankAcbOrder } from "@/components/composites/BankAcbOrder"
import { BankActs } from "@/components/composites/BankActs"
import { BankBanner } from "@/components/composites/BankBanner"
import { BankDestinations } from "@/components/composites/BankDestinations"
import { BankFloating } from "@/components/composites/BankFloating"
import { BankSummary } from "@/components/composites/BankSummary"
import { BankBidvBook } from "@/components/composites/BankBidvBook"
import { BankBidvCheck } from "@/components/composites/BankBidvCheck"
import { BankBidvHome } from "@/components/composites/BankBidvHome"
import { BankBidvLine } from "@/components/composites/BankBidvLine"
import { BankBidvOrder } from "@/components/composites/BankBidvOrder"
import { BankCamera } from "@/components/composites/BankCamera"
import { BankCheck } from "@/components/composites/BankCheck"
import { BankDetail } from "@/components/composites/BankDetail"
import { BankDone } from "@/components/composites/BankDone"
import { BankEntrance } from "@/components/composites/BankEntrance"
import { BankForm } from "@/components/composites/BankForm"
import { BankHome } from "@/components/composites/BankHome"
import { BankLedger } from "@/components/composites/BankLedger"
import { BankLens } from "@/components/composites/BankLens"
import { BankLines } from "@/components/composites/BankLines"
import { BankMbBook } from "@/components/composites/BankMbBook"
import { BankMbCheck } from "@/components/composites/BankMbCheck"
import { BankMbHome } from "@/components/composites/BankMbHome"
import { BankMbLine } from "@/components/composites/BankMbLine"
import { BankMbOrder } from "@/components/composites/BankMbOrder"
import { BankParties } from "@/components/composites/BankParties"
import { BankPickForm } from "@/components/composites/BankPickForm"
import { BankReceivers } from "@/components/composites/BankReceivers"
import { BankReview } from "@/components/composites/BankReview"
import { BankSafe } from "@/components/composites/BankSafe"
import { BankScan } from "@/components/composites/BankScan"
import { BankSheet } from "@/components/composites/BankSheet"
import { BankStaged } from "@/components/composites/BankStaged"
import { BankTabbed } from "@/components/composites/BankTabbed"
import { BankTcBanks } from "@/components/composites/BankTcBanks"
import { BankTcBook } from "@/components/composites/BankTcBook"
import { BankTcCheck } from "@/components/composites/BankTcCheck"
import { BankTcHome } from "@/components/composites/BankTcHome"
import { BankTcLine } from "@/components/composites/BankTcLine"
import { BankTcOrder } from "@/components/composites/BankTcOrder"
import { BankTcReceivers } from "@/components/composites/BankTcReceivers"
import { BankTpAmount } from "@/components/composites/BankTpAmount"
import { BankTpBook } from "@/components/composites/BankTpBook"
import { BankTpChat } from "@/components/composites/BankTpChat"
import { BankTpCheck } from "@/components/composites/BankTpCheck"
import { BankTpHome } from "@/components/composites/BankTpHome"
import { BankTpLine } from "@/components/composites/BankTpLine"
import { BankTpList } from "@/components/composites/BankTpList"
import { BankViewfinder } from "@/components/composites/BankViewfinder"
import { BankVpBanks } from "@/components/composites/BankVpBanks"
import { BankVpBook } from "@/components/composites/BankVpBook"
import { BankVpCheck } from "@/components/composites/BankVpCheck"
import { BankVpHome } from "@/components/composites/BankVpHome"
import { BankVpLine } from "@/components/composites/BankVpLine"
import { BankVpOrder } from "@/components/composites/BankVpOrder"
import { BankWho } from "@/components/composites/BankWho"
import { BankZoom } from "@/components/composites/BankZoom"
import type { BankActions, BankPhoneView, BankSection } from "@/modules/types"
import { BANK_PHONE } from "./classNames"

/** What a screen is drawn from. */
export type ScreenProps = { readonly props: BankPhoneView; readonly on: BankActions }

/** What an order made of two parts is drawn from. */
type OrderProps = { readonly view: BankPhoneView; readonly on: BankActions }

/** One part of the home, in the place the bank gives it. */
type SectionProps = ScreenProps & { readonly section: BankSection }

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

/** TPBank's order is its chat, with the amount sheet over it. */
const Talk = ({ view, on }: OrderProps): ReactElement => (
    <>
        <BankTpChat view={view} on={on} />
        <BankTpAmount view={view} on={on} />
    </>
)

/* Which part draws a screen is the bank's own choice, kept in its data. */
const CAMERAS = { frame: BankScan, camera: BankCamera, zoom: BankZoom, lens: BankLens, viewfinder: BankViewfinder }
const ORDERS = {
    filled: BankForm,
    picked: BankPickForm,
    staged: BankStaged,
    banner: BankBanner,
    floating: BankFloating,
    stacked: BankBidvOrder,
    sectioned: BankAcbOrder,
    carded: BankMbOrder,
    underlined: BankVpOrder,
    sentence: BankTcOrder,
    chat: Talk,
}
const CHECKS = {
    cards: BankCheck,
    rows: BankReview,
    parties: BankParties,
    sheet: BankSafe,
    summary: BankSummary,
    listed: BankBidvCheck,
    blocks: BankAcbCheck,
    framed: BankMbCheck,
    paired: BankVpCheck,
    overlay: BankTcCheck,
    spoken: BankTpCheck,
}
const RECEIVERS = {
    filled: BankReceivers,
    picked: BankReceivers,
    staged: BankReceivers,
    banner: BankEntrance,
    floating: BankDestinations,
    stacked: BankReceivers,
    sectioned: BankReceivers,
    carded: BankReceivers,
    underlined: BankReceivers,
    sentence: BankTcReceivers,
    chat: BankTpList,
}
const HISTORIES = {
    account: BankLedger,
    tabbed: BankTabbed,
    days: BankBidvBook,
    notices: BankAcbBook,
    statement: BankMbBook,
    lined: BankVpBook,
    dated: BankTcBook,
    talked: BankTpBook,
}

const HOMES = {
    skyline: BankBidvHome,
    tiles: BankAcbHome,
    blue: BankMbHome,
    green: BankVpHome,
    seasonal: BankTcHome,
    purple: BankTpHome,
}
const DETAILS = {
    drawer: BankBidvLine,
    page: BankAcbLine,
    card: BankMbLine,
    status: BankVpLine,
    risen: BankTcLine,
    bubble: BankTpLine,
}
const BANK_PAGES = { lettered: BankAcbBanks, rows: BankVpBanks, asked: BankTcBanks }

/** One transfer opened: the shared page, or the bank's own over its history. */
const Detail = ({ props, on }: ScreenProps): ReactElement | null => {
    const { flow } = props.theme
    if (props.detail === undefined) return null
    if (flow.detail === undefined || flow.history === "list") return <BankDetail view={props} line={props.detail} />
    const History = HISTORIES[flow.history]
    const Line = DETAILS[flow.detail]
    return (
        <>
            <History view={props} on={on} />
            <Line view={props} on={on} line={props.detail} />
        </>
    )
}

/** The history, as the plain list or as the bank's own page. */
const History = ({ props, on }: ScreenProps): ReactElement => {
    const { history } = props.theme.flow
    if (history === "list")
        return <BankLines lines={props.history} empty={props.words.noHistory} words={props.words.simulated} />
    const Page = HISTORIES[history]
    return <Page view={props} on={on} />
}

/** The home, as one piece of the bank's own or as the sections the bank stacks. */
const Home = ({ props, on }: ScreenProps): ReactElement => {
    const { home } = props.theme.flow
    if (home !== undefined) {
        const Page = HOMES[home]
        return <Page view={props} on={on} />
    }
    return (
        <div className={BANK_PHONE.home}>
            {props.theme.sections.map((section) => (
                <Section key={section} props={props} on={on} section={section} />
            ))}
        </div>
    )
}

/** The screen the person stands on, each drawn by the part the bank's flow names. */
export const Screen = (props: ScreenProps): ReactElement => {
    const { props: view, on } = props
    if (view.stage === "loading") return <output className={BANK_PHONE.muted}>{view.words.loading}</output>
    const { flow } = view.theme
    const Camera = CAMERAS[flow.scan]
    const Order = ORDERS[flow.form]
    const Check = CHECKS[flow.check]
    if (view.stage === "scan") return <Camera view={view} on={on} />
    if (view.stage === "receiver") return <BankWho view={view} on={on} />
    if (view.stage === "receivers") {
        const Receivers = RECEIVERS[flow.form]
        return <Receivers view={view} on={on} />
    }
    if (view.stage === "form") return <Order view={view} on={on} />
    if (view.stage === "confirm") return <Check view={view} on={on} />
    if (view.stage === "detail") return <Detail props={view} on={on} />
    if (view.stage === "history") return <History props={view} on={on} />
    if (view.stage === "receipt" && view.receipt !== undefined)
        return <BankDone view={view} on={on} receipt={view.receipt} />
    return <Home props={view} on={on} />
}

/** What the sheet over the order is drawn from. */
type SheetProps = { readonly props: BankPhoneView; readonly on: BankActions }

/** The sheet over the order: the bank's own page of banks where it has one, else the shared sheet. */
export const Sheet = (props: SheetProps): ReactElement => {
    const { props: view, on } = props
    const page = view.theme.flow.banks
    if (view.sheet !== "banks" || page === undefined) return <BankSheet view={view} on={on} />
    const Banks = BANK_PAGES[page]
    return <Banks view={view} on={on} />
}
