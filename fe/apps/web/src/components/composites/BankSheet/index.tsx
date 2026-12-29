import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_SHEET } from "./classNames"

/** What the sheet is drawn from. */
type BankSheetProps = { readonly view: BankView; readonly on: BankActions }

/** The banks, searched by name. */
const Banks = (props: BankSheetProps): ReactElement => (
    <>
        <label className={BANK_SHEET.find}>
            <PhoneGlyph name="bank/search" />
            <input
                autoComplete="off"
                placeholder={props.view.words.searchBank}
                value={props.view.search}
                onChange={(event) => props.on.writeSearch(event.target.value)}
            />
        </label>
        <ul className={BANK_SHEET.rows}>
            {props.view.directory.map((bank) => (
                <li key={bank.code}>
                    <button type="button" className={BANK_SHEET.item} onClick={() => props.on.pickBank(bank.code)}>
                        <span className={BANK_SHEET.mark} aria-hidden="true">
                            {bank.logo === null ? (
                                bank.short.charAt(0)
                            ) : (
                                <BankLogo logo={bank.logo} statics={props.view.statics} part="mark" height={24} />
                            )}
                        </span>
                        <span>
                            <b>
                                {bank.short}
                                {props.view.theme.flow.form === "staged" ? (
                                    <em>
                                        {bank.code === props.view.theme.id
                                            ? props.view.words.sameSystem
                                            : props.view.words.fastTag}
                                    </em>
                                ) : null}
                            </b>
                            <small>{bank.full}</small>
                        </span>
                    </button>
                </li>
            ))}
        </ul>
    </>
)

/** The receivers the person can send to: the shop's own accounts. */
const Contacts = (props: BankSheetProps): ReactElement => (
    <ul className={BANK_SHEET.rows}>
        {props.view.payees.map((payee) => (
            <li key={payee.id}>
                <button type="button" className={BANK_SHEET.item} onClick={() => props.on.choose(payee.id)}>
                    <span className={BANK_SHEET.mark} aria-hidden="true">
                        {payee.bank.charAt(0)}
                    </span>
                    <span>
                        <b>{payee.holder}</b>
                        <small>{`${payee.number} · ${payee.bank}`}</small>
                    </span>
                </button>
            </li>
        ))}
    </ul>
)

/** The sheet over the order: the list of banks, or of receivers. */
export const BankSheet = (props: BankSheetProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_SHEET.dim}>
            <div className={BANK_SHEET.list}>
                <span className={BANK_SHEET.top}>
                    <b>{props.view.sheet === "banks" ? props.view.words.chooseBank : props.view.words.contacts}</b>
                    <button type="button" aria-label={props.view.words.close} onClick={props.on.closeSheet}>
                        <PhoneGlyph name="bank/close" />
                    </button>
                </span>
                {props.view.sheet === "banks" ? (
                    <Banks view={props.view} on={props.on} />
                ) : (
                    <Contacts view={props.view} on={props.on} />
                )}
            </div>
        </div>
    </Fragment>
)
