import type { ReactElement } from "react"
import { BankAcbCheck } from "@/components/composites/BankAcbCheck"
import { BankAcbOrder } from "@/components/composites/BankAcbOrder"
import { BankBanner } from "@/components/composites/BankBanner"
import { BankBidvCheck } from "@/components/composites/BankBidvCheck"
import { BankBidvOrder } from "@/components/composites/BankBidvOrder"
import { BankCamera } from "@/components/composites/BankCamera"
import { BankCheck } from "@/components/composites/BankCheck"
import { BankDestinations } from "@/components/composites/BankDestinations"
import { BankEntrance } from "@/components/composites/BankEntrance"
import { BankFloating } from "@/components/composites/BankFloating"
import { BankForm } from "@/components/composites/BankForm"
import { BankLens } from "@/components/composites/BankLens"
import { BankMbCheck } from "@/components/composites/BankMbCheck"
import { BankMbOrder } from "@/components/composites/BankMbOrder"
import { BankParties } from "@/components/composites/BankParties"
import { BankPickForm } from "@/components/composites/BankPickForm"
import { BankReceivers } from "@/components/composites/BankReceivers"
import { BankReview } from "@/components/composites/BankReview"
import { BankSafe } from "@/components/composites/BankSafe"
import { BankScan } from "@/components/composites/BankScan"
import { BankStaged } from "@/components/composites/BankStaged"
import { BankSummary } from "@/components/composites/BankSummary"
import { BankTcCheck } from "@/components/composites/BankTcCheck"
import { BankTcOrder } from "@/components/composites/BankTcOrder"
import { BankTcReceivers } from "@/components/composites/BankTcReceivers"
import { BankTpAmount } from "@/components/composites/BankTpAmount"
import { BankTpChat } from "@/components/composites/BankTpChat"
import { BankTpCheck } from "@/components/composites/BankTpCheck"
import { BankTpList } from "@/components/composites/BankTpList"
import { BankViewfinder } from "@/components/composites/BankViewfinder"
import { BankVpCheck } from "@/components/composites/BankVpCheck"
import { BankVpOrder } from "@/components/composites/BankVpOrder"
import { BankWho } from "@/components/composites/BankWho"
import { BankZoom } from "@/components/composites/BankZoom"
import type { BankActions, BankPhoneView } from "@/modules/types"

/** What an order screen is drawn from. */
type BankOrderScreenProps = { readonly view: BankPhoneView; readonly on: BankActions }

/** TPBank's order is its chat, with the amount sheet over it. */
const Talk = ({ view, on }: BankOrderScreenProps): ReactElement => (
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
/** The screens on the way of one transfer: the camera, the receivers, the order and its check. */
export const BankOrderScreen = (props: BankOrderScreenProps): ReactElement => {
    const { view, on } = props
    const { flow } = view.theme
    const Camera = CAMERAS[flow.scan]
    const Receivers = RECEIVERS[flow.form]
    const Order = ORDERS[flow.form]
    const Check = CHECKS[flow.check]
    if (view.stage === "scan") return <Camera view={view} on={on} />
    if (view.stage === "receiver") return <BankWho view={view} on={on} />
    if (view.stage === "receivers") return <Receivers view={view} on={on} />
    if (view.stage === "form") return <Order view={view} on={on} />
    return <Check view={view} on={on} />
}
