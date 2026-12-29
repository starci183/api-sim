import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_SUM } from "./classNames"

/** What the field is drawn from, and what it says while empty. */
type BankSumProps = { readonly view: BankView; readonly on: BankActions; readonly placeholder: string }

/** The amount of a bank's own order: typed on the number pad the phone raises, cleared by the cross. */
export const BankSum = (props: BankSumProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <span
            className={BANK_SUM.field}
            data-focus={props.view.isPadUp}
            // the pad takes the foot of the screen, so the field moves up into what is left
            ref={(node) => (props.view.isPadUp ? node?.scrollIntoView({ block: "nearest" }) : undefined)}
        >
            <input
                className={BANK_SUM.input}
                inputMode="none"
                autoComplete="off"
                aria-label={props.view.words.amount}
                placeholder={props.placeholder}
                size={Math.max(1, props.view.amount.length || props.placeholder.length)}
                value={props.view.amount}
                onFocus={() => props.on.showPad(true)}
                onClick={() => props.on.showPad(true)}
                onChange={(event) => props.on.writeAmount(event.target.value)}
            />
            <span className={BANK_SUM.unit}>{props.view.unit}</span>
            {props.view.isPadUp && props.view.amount !== "" ? (
                <button
                    type="button"
                    className={BANK_SUM.clear}
                    aria-label={props.view.words.close}
                    onClick={props.on.clearAmount}
                >
                    <svg viewBox="0 0 14 14" aria-hidden="true">
                        <path d="m2 2 10 10M12 2 2 12" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                </button>
            ) : null}
        </span>
    </Fragment>
)
