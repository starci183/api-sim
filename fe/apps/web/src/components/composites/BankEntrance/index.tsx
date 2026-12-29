import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankTabs } from "@/components/leaves/BankTabs"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_CHOOSER } from "./classNames"

/** What the choice of a bank is drawn from. */
type BankEntranceProps = { readonly view: BankView; readonly on: BankActions }

/** How many banks stand in the grid before the search is used. */
const POPULAR = 12

/** The bank the money goes to, chosen first: a search, the banks most used and the receivers paid before. */
export const BankEntrance = (props: BankEntranceProps): ReactElement => {
    const pay = (code: string): void => {
        props.on.pickBank(code)
        props.on.openForm()
    }
    return (
        <Fragment reason="external: a bank app">
            <label className={BANK_CHOOSER.seek}>
                <PhoneGlyph name="bank/search" />
                <input
                    className={BANK_CHOOSER.input}
                    autoComplete="off"
                    aria-label={props.view.words.findBank}
                    placeholder={props.view.words.findBank}
                    value={props.view.search}
                    onChange={(event) => props.on.writeSearch(event.target.value)}
                />
                <button type="button" className={BANK_CHOOSER.paste} onClick={() => props.on.act("more")}>
                    {props.view.words.pasteShort}
                </button>
            </label>
            <b className={BANK_CHOOSER.heading}>{props.view.words.popularBanks}</b>
            <div className={BANK_CHOOSER.grid}>
                {props.view.directory.slice(0, POPULAR).map((bank) => (
                    <button
                        key={bank.code}
                        title={bank.full}
                        type="button"
                        className={BANK_CHOOSER.bank}
                        onClick={() => pay(bank.code)}
                    >
                        <BankLogo logo={bank.logo} statics={props.view.statics} part="mark" height={22} isBoxed />
                        {bank.short}
                    </button>
                ))}
            </div>
            <BankTabs
                names={[props.view.words.savedReceivers, props.view.words.templatesTab]}
                at={0}
                look="chooser"
                onOther={() => props.on.act("more")}
            />
            <div className={BANK_CHOOSER.rows}>
                {props.view.payees.map((payee) => (
                    <button
                        key={payee.id}
                        type="button"
                        className={BANK_CHOOSER.row}
                        title={payee.bank}
                        onClick={() => props.on.choose(payee.id)}
                    >
                        <span className={BANK_CHOOSER.face} aria-hidden="true">
                            <BankLogo
                                logo={props.view.directory.find((bank) => bank.short === payee.bank)?.logo ?? null}
                                statics={props.view.statics}
                                part="mark"
                                height={22}
                            />
                        </span>
                        <span>
                            <b>{payee.holder}</b>
                            <small>{`${payee.bank} - ***${payee.number.slice(-4)}`}</small>
                        </span>
                        <PhoneGlyph name="bank/history" />
                    </button>
                ))}
            </div>
        </Fragment>
    )
}
