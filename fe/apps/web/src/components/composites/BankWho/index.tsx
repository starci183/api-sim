import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_WHO } from "./classNames"

/** What the receiver is chosen from. */
type BankWhoProps = { readonly view: BankView; readonly on: BankActions }

/** How many banks are offered before the list is opened. */
const SUGGESTED = 5

/** Who is paid, by account number and bank, before the order. */
export const BankWho = (props: BankWhoProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_WHO.tabs}>
            {[props.view.words.number, props.view.words.cardNumber].map((name, at) => (
                <button
                    key={name}
                    type="button"
                    className={BANK_WHO.tab}
                    aria-pressed={at === 0}
                    onClick={() => (at === 0 ? undefined : props.on.act("more"))}
                >
                    {name}
                </button>
            ))}
        </div>
        <div className={BANK_WHO.field}>
            <input
                className={BANK_WHO.number}
                inputMode="numeric"
                autoComplete="off"
                aria-label={props.view.words.accountAlias}
                placeholder={props.view.words.accountAlias}
                value={props.view.typed}
                onChange={(event) => props.on.writeNumber(event.target.value)}
            />
            <button type="button" aria-label={props.view.words.scan} onClick={() => props.on.act("scan")}>
                <PhoneGlyph name="bank/scanbox" />
            </button>
        </div>
        <button type="button" className={BANK_WHO.field} onClick={() => props.on.openSheet("banks")}>
            <PhoneGlyph name="bank/bank" />
            <span>{props.view.picked?.short ?? props.view.words.chooseBank}</span>
            <PhoneGlyph name="bank/caret" />
        </button>
        <b className={BANK_WHO.heading}>{props.view.words.suggestedBanks}</b>
        <div className={BANK_WHO.banks}>
            {props.view.directory.slice(0, SUGGESTED).map((bank) => (
                <button
                    key={bank.code}
                    type="button"
                    className={BANK_WHO.bank}
                    onClick={() => props.on.pickBank(bank.code)}
                >
                    {bank.logo === null ? (
                        <PhoneGlyph name="bank/bank" />
                    ) : (
                        <BankLogo logo={bank.logo} statics={props.view.statics} part="mark" height={24} isBoxed />
                    )}
                    {bank.short}
                </button>
            ))}
        </div>
        <button
            type="button"
            className={BANK_WHO.go}
            disabled={props.view.payee === undefined}
            onClick={props.on.openForm}
        >
            {props.view.words.next}
        </button>
    </Fragment>
)
