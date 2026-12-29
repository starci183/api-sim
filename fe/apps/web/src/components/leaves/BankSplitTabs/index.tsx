import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankTab } from "@/modules/types"

/** The tabs, the chosen one, the classes of the bank's row and tab, and the way to choose. */
type BankSplitTabsProps = {
    readonly tabs: ReadonlyArray<readonly [BankTab, string]>
    readonly chosen: BankTab
    readonly row: string
    readonly tab: string
    readonly onChoose: (tab: BankTab) => void
}

/** The tabs of a history that splits money in and money out. */
export const BankSplitTabs = (props: BankSplitTabsProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={props.row}>
            {props.tabs.map(([tab, name]) => (
                <button
                    key={tab}
                    type="button"
                    className={props.tab}
                    aria-pressed={tab === props.chosen}
                    onClick={() => props.onChoose(tab)}
                >
                    {name}
                </button>
            ))}
        </div>
    </Fragment>
)
