import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankEntryRow } from "@/components/leaves/BankEntryRow"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { TC_RECEIVERS } from "./classNames"

/** What the choice is drawn from. */
type BankTcReceiversProps = { readonly view: BankView; readonly on: BankActions }

/** The three ways to name a receiver; only the account number is played. */
const WAYS: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["way_account", "bank/bank"],
    ["way_phone", "bank/phone"],
    ["way_card", "bank/card"],
]

/** Techcombank's "send to another person": the ways to name one, then the saved receivers. */
export const BankTcReceivers = (props: BankTcReceiversProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TC_RECEIVERS.page}>
                <div className={TC_RECEIVERS.ways}>
                    {WAYS.map(([name, glyph], place) => (
                        <button
                            key={name}
                            type="button"
                            className={TC_RECEIVERS.way}
                            onClick={() => (place === 0 ? on.openForm() : on.act("more"))}
                        >
                            <PhoneGlyph name={glyph} />
                            <b>{view.words.own[name]}</b>
                            <small>{view.words.own[`${name}_note`]}</small>
                        </button>
                    ))}
                </div>
                <b className={TC_RECEIVERS.heading}>{view.words.own.saved}</b>
                <ul className={TC_RECEIVERS.saved}>
                    {view.payees.map((payee) => (
                        <BankEntryRow
                            key={payee.id}
                            row={TC_RECEIVERS.row}
                            mark={
                                <BankLogo
                                    logo={payee.logo}
                                    statics={view.statics}
                                    part="list"
                                    height={20}
                                    place={TC_RECEIVERS.logo}
                                />
                            }
                            name={payee.holder}
                            detail={`${payee.bank} \u00b7 ${payee.number}`}
                            onPress={() => on.choose(payee.id)}
                        />
                    ))}
                </ul>
            </div>
        </Fragment>
    )
}
