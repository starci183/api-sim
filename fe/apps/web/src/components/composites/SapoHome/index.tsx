import { sapoLogo, sapoSay, SapoScreen } from "@/components/branches/SapoScreen"
import { SapoTabs } from "@/components/branches/SapoTabs"
import { SapoPartsToast } from "@/components/leaves/SapoParts"
import { SAPO_UI, shopDate, shopShortDay, shopTime } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps, SapoSpan, SapoStateData, SapoStateOrder, SapoFigures, SapoPoint } from "@/modules/types"
import { SapoHomeFigures, SapoHomeHeader, SapoHomeQuick, SapoHomeWaiting } from "./component"

const SPANS = ["today", "week", "month"] as const

type SapoHomeProps = DeskSkinProps

/** Sapo's overview: who and which shop, the figures of a span, the quick actions and what waits. */
export const SapoHome = (props: SapoHomeProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const [span, setSpan] = useState<SapoSpan>("today")
    const [presses, setPresses] = useState(0)
    // the clock is read once for the screen, so the figures do not move under the reader
    const [now, setNow] = useState(() => Date.now())
    const figures = sapoFigures(state, span, now)
    const orders = (): void => props.on.openKind("orders")
    const soon = (): void => setPresses((count) => count + 1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title=""
                foot={
                    <>
                        <SapoPartsToast presses={presses} label={t("soon")} />
                        <SapoTabs
                            say={t}
                            current="home"
                            onOpen={(id) => {
                                if (id === "products") props.on.openKind("products")
                                else if (id !== "home") props.on.go(id)
                            }}
                        />
                    </>
                }
                body={
                    <>
                        <SapoHomeHeader
                            t={t}
                            organization={props.props.desk.organization}
                            logo={sapoLogo(props.props.desk)}
                            waiting={figures.unapproved}
                            onBell={orders}
                        />
                        <div className={SAPO_UI.section}>
                            <span className={SAPO_UI.segments}>
                                {SPANS.map((each) => (
                                    <button
                                        key={each}
                                        type="button"
                                        aria-pressed={each === span}
                                        onClick={() => {
                                            setNow(Date.now())
                                            setSpan(each)
                                        }}
                                    >
                                        {t(each)}
                                    </button>
                                ))}
                            </span>
                            <SapoHomeFigures figures={figures} t={t} onDetail={orders} />
                        </div>
                        <div className={SAPO_UI.section}>
                            <b>{t("quick")}</b>
                            <SapoHomeQuick t={t} onSell={() => props.on.go("pos")} onSoon={soon} />
                        </div>
                        <SapoHomeWaiting t={t} figures={figures} onOpen={orders} />
                    </>
                }
            />
        </Fragment>
    )
}

const DAY = 86_400_000

/** The number of the day in the shop's calendar. */
const dayOf = (at: Date): number => Math.floor(at.getTime() / DAY)

/** The first day of the span that ends today; a week starts on Monday. */
const firstDay = (span: SapoSpan, today: Date): number => {
    if (span === "today") return dayOf(today)
    if (span === "week") return dayOf(today) - ((today.getUTCDay() + 6) % 7)
    return dayOf(today) - today.getUTCDate() + 1
}

const sumOf = (orders: ReadonlyArray<SapoStateOrder>): number =>
    orders.reduce((sum, order) => sum + Number(order.total_price), 0)

/** One point an hour of today, or one a day of a longer span, up to now: the line ends where the clock stands. */
const pointsOf = (span: SapoSpan, today: Date, orders: ReadonlyArray<SapoStateOrder>): ReadonlyArray<SapoPoint> => {
    const made = orders.map((order) => ({ order, at: shopTime(order.created_on) }))
    if (span === "today") {
        return Array.from({ length: today.getUTCHours() + 1 }, (_, hour) => ({
            label: `${hour}h`,
            value: sumOf(made.filter((each) => each.at.getUTCHours() === hour).map((each) => each.order)),
        }))
    }
    const first = firstDay(span, today)
    return Array.from({ length: dayOf(today) - first + 1 }, (_, index) => ({
        label: shopShortDay(new Date((first + index) * DAY)),
        value: sumOf(made.filter((each) => dayOf(each.at) === first + index).map((each) => each.order)),
    }))
}

/** The figures of a span for the home screen. */
const sapoFigures = (data: SapoStateData | null, span: SapoSpan, now: number): SapoFigures => {
    const today = shopTime(now)
    const first = firstDay(span, today)
    const live = (data?.orders ?? []).filter((order) => order.cancelled_on === null)
    const orders = live.filter((order) => dayOf(shopTime(order.created_on)) >= first)
    const revenue = sumOf(orders)
    return {
        when: span === "today" ? shopDate(today) : `${shopShortDay(new Date(first * DAY))} - ${shopDate(today)}`,
        orders: orders.length,
        revenue,
        average: orders.length === 0 ? 0 : revenue / orders.length,
        items: orders.flatMap((order) => order.line_items).reduce((sum, line) => sum + line.quantity, 0),
        points: pointsOf(span, today, orders),
        unpaid: live.filter((order) => order.financial_status === "pending").length,
        unapproved: live.filter((order) => !order.confirmed).length,
        waiting: live.filter((order) => order.confirmed && order.fulfillment_status === null).length,
    }
}
