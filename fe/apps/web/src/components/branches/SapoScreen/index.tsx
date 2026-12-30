import { Fragment, type BadgeTone } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SAPO_UI, shopPictureUrl } from "@/modules/config"
import type { DeskData, DeskWords, SapoStateOrder } from "@/modules/types"

/** One screen of the app: a bar, what scrolls, a foot. */
interface SapoScreenProps {
    readonly title: string
    readonly left?: ReactNode
    readonly right?: ReactNode
    readonly body: ReactNode
    readonly foot?: ReactNode
    /** The counter's bar is blue. */
    readonly isBlue?: boolean
}

/** A screen of the app, with its bar. */
export const SapoScreen = (props: SapoScreenProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={SAPO_UI.screen}>
            <header className={SAPO_UI.nav} data-look={props.isBlue === true ? "blue" : undefined}>
                {props.left ?? <span className={SAPO_UI.side} />}
                <span className={SAPO_UI.navTitle}>{props.title}</span>
                {props.right ?? <span className={SAPO_UI.side} />}
            </header>
            <div className={SAPO_UI.scroll}>{props.body}</div>
            {props.foot}
        </div>
    </Fragment>
)

/** The words of Sapo's app as the reader made them; empty before the records stand. */
export const sapoSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "sapo" ? desk.state.say : () => "")

/** Where the shop's logo at Sapo is served; empty when the account has none. */
export const sapoLogo = (desk: DeskData): string =>
    desk.state?.vendor === "sapo" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""

/** A badge of a row: its words and its colour. A `warning` one waits for somebody and carries the ring. */
interface SapoOrderBadge {
    readonly word: string
    readonly tone: BadgeTone
}

/** What an order's third line says. */
export const badgesOf = (order: SapoStateOrder): ReadonlyArray<SapoOrderBadge> => {
    if (order.cancelled_on !== null) return [{ word: "stage.cancelled", tone: "danger" }]
    if (order.financial_status === "refunded") return [{ word: "stage.refunded", tone: "muted" }]
    const isPaid = order.financial_status === "paid"
    const isSent = order.fulfillment_status !== null
    if (isPaid && isSent) return [{ word: "done", tone: "muted" }]
    return [
        ...(isPaid ? [] : [{ word: "unpaidBadge", tone: "warning" } as const]),
        ...(isSent ? [] : [{ word: order.confirmed ? "unsent" : "unapproved", tone: "warning" } as const]),
    ]
}
