import { SapoGlyph, SapoIconButton, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords } from "@/modules/types"
import { ORDER_TABS } from "./orders"

type SapoListSearchProps = {
    readonly t: DeskWords
    readonly typed: string
    readonly isOrders: boolean
    readonly onType: (typed: string) => void
    readonly onSoon: () => void
}

/** The search field over the rows, with the barcode reader, which is not played. */
export const SapoListSearch = (props: SapoListSearchProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <label className={SAPO_UI.search}>
            <SapoGlyph name="search" size={18} />
            <input
                value={props.typed}
                placeholder={props.t(props.isOrders ? "searchHint" : "searchRecords")}
                aria-label={props.t("searchRecords")}
                onChange={(event) => props.onType(event.target.value)}
            />
            <SapoIconButton
                label={props.t("barcode")}
                icon={<SapoGlyph name="barcode" size={20} />}
                isDimmed
                onPress={props.onSoon}
            />
        </label>
    </Fragment>
)

type SapoListTabsProps = {
    readonly t: DeskWords
    readonly current: string
    /** How many orders the tab and the search left. */
    readonly count: number
    readonly onTab: (id: string) => void
}

/** The text tabs over the order list and their count. */
export const SapoListTabs = (props: SapoListTabsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.segments} data-look="text">
            {ORDER_TABS.map((each) => (
                <button
                    key={each.id}
                    type="button"
                    aria-pressed={each.id === props.current}
                    onClick={() => props.onTab(each.id)}
                >
                    {props.t(each.word)}
                </button>
            ))}
        </span>
        <span className={SAPO_UI.count}>{props.t("count", { count: props.count })}</span>
    </Fragment>
)

type SapoListActsProps = { readonly t: DeskWords; readonly onTurn: () => void; readonly onSoon: () => void }

/** The two icons at the right of the bar: the order of the rows, and the filters, which are not played. */
export const SapoListActs = (props: SapoListActsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.side}>
            <SapoIconButton label={props.t("sort")} icon={<SapoGlyph name="sort" />} onPress={props.onTurn} />
            <SapoIconButton
                label={props.t("filter")}
                icon={<SapoGlyph name="filter" />}
                isDimmed
                onPress={props.onSoon}
            />
        </span>
    </Fragment>
)
