import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLogoData, BankView } from "@/modules/types"
import { BANK_SHEET } from "./classNames"

/** What the sheet is drawn from. */
type BankSheetProps = { readonly view: BankView; readonly on: BankActions }

/** What one row of the sheet is drawn from: its mark, its two lines and what a press does. */
type RowProps = {
    readonly view: BankView
    readonly logo: BankLogoData | null
    readonly name: string
    readonly tag?: string | undefined
    readonly detail: string
    readonly onPress: () => void
}

const Row = (props: RowProps): ReactElement => (
    <li>
        <button type="button" className={BANK_SHEET.item} onClick={props.onPress}>
            <BankLogo logo={props.logo} statics={props.view.statics} part="list" height={20} place={BANK_SHEET.mark} />
            <span>
                <b>
                    {props.name}
                    {props.tag === undefined ? null : <em>{props.tag}</em>}
                </b>
                <small>{props.detail}</small>
            </span>
        </button>
    </li>
)

/** The word after a bank's name, in the bank that says whether a transfer stays inside it. */
const tagOf = (view: BankView, code: string): string | undefined => {
    if (view.theme.flow.form !== "staged") return undefined
    return code === view.theme.id ? view.words.sameSystem : view.words.fastTag
}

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
                <Row
                    key={bank.code}
                    view={props.view}
                    logo={bank.logo}
                    name={bank.short}
                    tag={tagOf(props.view, bank.code)}
                    detail={bank.full}
                    onPress={() => props.on.pickBank(bank.code)}
                />
            ))}
        </ul>
    </>
)

/** The receivers the person can send to: the shop's own accounts. */
const Contacts = (props: BankSheetProps): ReactElement => (
    <ul className={BANK_SHEET.rows}>
        {props.view.payees.map((payee) => (
            <Row
                key={payee.id}
                view={props.view}
                logo={payee.logo}
                name={payee.holder}
                detail={`${payee.number} \u00b7 ${payee.bank}`}
                onPress={() => props.on.choose(payee.id)}
            />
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
