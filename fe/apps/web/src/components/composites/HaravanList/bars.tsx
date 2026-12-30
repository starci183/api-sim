import { HaravanButton, HaravanGlyph, HARAVAN_UI } from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords, HaravanStateOrder } from "@/modules/types"

/** The tabs over the order table, each with what it keeps. */
export const HARAVAN_TABS = [
    { id: "allOrders", keeps: (_order: HaravanStateOrder): boolean => true },
    {
        id: "fresh",
        keeps: (order: HaravanStateOrder): boolean => order.confirmed_at === null && order.cancelled_at === null,
    },
    {
        id: "unsent",
        keeps: (order: HaravanStateOrder): boolean =>
            order.fulfillment_status !== "fulfilled" && order.cancelled_at === null,
    },
    {
        id: "unpaid",
        keeps: (order: HaravanStateOrder): boolean =>
            order.financial_status === "pending" && order.cancelled_at === null,
    },
] as const

/** What the two bars over a table are given. */
type HaravanListBarsProps = {
    readonly t: DeskWords
    /** The tabs on show; the first is the one that keeps all. */
    readonly tabs: ReadonlyArray<string>
    readonly current: string
    readonly typed: string
    readonly onTab: (id: string) => void
    readonly onType: (typed: string) => void
    readonly onSoon: () => void
}

/** The tabs of the list, the filter button and the search. */
export const HaravanListBars = (props: HaravanListBarsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={HARAVAN_UI.tabs}>
            {props.tabs.map((id) => (
                <button
                    key={id}
                    type="button"
                    className={HARAVAN_UI.tab}
                    aria-pressed={id === props.current}
                    onClick={() => props.onTab(id)}
                >
                    {props.t(id)}
                </button>
            ))}
            <button type="button" className={HARAVAN_UI.tab} data-off="true" onClick={props.onSoon}>
                {props.t("moreTabs")}
                <HaravanGlyph name="down" size={14} />
            </button>
        </div>
        <div className={HARAVAN_UI.filters}>
            <HaravanButton label={props.t("addFilter")} isDimmed onPress={props.onSoon} />
            <input
                className={HARAVAN_UI.field}
                value={props.typed}
                placeholder={props.t("search")}
                aria-label={props.t("search")}
                onChange={(event) => props.onType(event.target.value)}
            />
        </div>
    </Fragment>
)
