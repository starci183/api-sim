import type { DeskWords } from "@/modules/types"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SAPO_UI } from "./classNames"
import { sapoMoney } from "./words"

interface SapoMoneyTakeProps {
    readonly say: DeskWords
    readonly total: number
    /** What the customer hands over. */
    readonly given: number
    /** Without it the sum stands as it is and no amounts are offered. */
    readonly onGive?: (given: number) => void
}

/** The sums a customer is likely to hand over: the exact one, then the next round notes. */
const offersOf = (total: number): ReadonlyArray<number> => [
    ...new Set([total, ...[50_000, 100_000, 500_000].map((note) => Math.ceil(total / note) * note)]),
]

/** Taking money: the method, the boxed sum and the amounts offered. */
export const SapoMoneyTake = (props: SapoMoneyTakeProps): ReactElement => {
    const t = props.say
    const { onGive } = props
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.section}>
                <span className={SAPO_UI.muted}>{t("method")}</span>
                <select className={SAPO_UI.field}>
                    <option>{t("cash")}</option>
                </select>
                <span className={SAPO_UI.sum}>
                    <span className={SAPO_UI.muted}>{t("given")}</span>
                    <b className={SAPO_UI.big}>{sapoMoney(t, props.given)}</b>
                </span>
                {onGive === undefined ? null : (
                    <span className={SAPO_UI.pills}>
                        {offersOf(props.total).map((offer) => (
                            <button
                                key={offer}
                                type="button"
                                className={SAPO_UI.pill}
                                aria-pressed={offer === props.given}
                                onClick={() => onGive(offer)}
                            >
                                {sapoMoney(t, offer)}
                            </button>
                        ))}
                    </span>
                )}
            </div>
        </Fragment>
    )
}
