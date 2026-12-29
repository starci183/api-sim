import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BANK_TABS } from "./classNames"

/** A row of tabs: their names, the one that is shown, how the row looks, and what a press on another does. */
type BankTabsProps = {
    readonly names: ReadonlyArray<string>
    readonly at: number
    readonly look: keyof typeof BANK_TABS
    readonly onOther: () => void
}

/** The tabs of a screen of a bank app; only one of them is played. */
export const BankTabs = (props: BankTabsProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <span className={BANK_TABS[props.look].row}>
            {props.names.map((name, at) => (
                <button
                    key={name}
                    type="button"
                    className={BANK_TABS[props.look].tab}
                    aria-pressed={at === props.at}
                    onClick={() => (at === props.at ? undefined : props.onOther())}
                >
                    {name}
                </button>
            ))}
        </span>
    </Fragment>
)
