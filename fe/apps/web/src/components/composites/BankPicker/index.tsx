import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import type { BankChoice, BankId } from "@/modules/types"
import { BANK_PICKER } from "./classNames"
import "./bank-picker.fragment.css"

/** The question, the banks, and the way to choose one. */
type BankPickerProps = { readonly view: BankChoice; readonly on: BankPickerActions }

/** What the picker reports. */
interface BankPickerActions {
    readonly choose: (id: BankId) => void
}

/** The banks the played person can pay with, each with its mark and its name. */
export const BankPicker = (props: BankPickerProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <fieldset className={BANK_PICKER.root}>
            <legend className={BANK_PICKER.title}>
                {props.view.title}
                <small>{props.view.of}</small>
            </legend>
            <div className={BANK_PICKER.grid}>
                {props.view.banks.map((bank) => (
                    <button
                        key={bank.id}
                        type="button"
                        className={BANK_PICKER.one}
                        aria-pressed={bank.id === props.view.chosen}
                        onClick={() => props.on.choose(bank.id)}
                    >
                        <span className={BANK_PICKER.logo}>
                            {bank.logo === null ? null : (
                                <BankLogo
                                    logo={bank.logo}
                                    statics={props.view.statics}
                                    part="mark"
                                    height={bank.id === "bidv" || bank.id === "acb" ? 14 : 28}
                                />
                            )}
                        </span>
                        {bank.name}
                    </button>
                ))}
            </div>
        </fieldset>
    </Fragment>
)
