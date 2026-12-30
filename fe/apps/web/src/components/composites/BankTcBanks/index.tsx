import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankEntryRow } from "@/components/leaves/BankEntryRow"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { TC_BANKS } from "./classNames"

/** What the page of banks is drawn from. */
type BankTcBanksProps = { readonly view: BankView; readonly on: BankActions }

/** Techcombank's page of banks: the sentence goes on, "which bank?" is the field, the banks answer below. */
export const BankTcBanks = (props: BankTcBanksProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <section className={TC_BANKS.page} aria-label={view.words.chooseBank}>
                <button type="button" className={TC_BANKS.close} aria-label={view.words.close} onClick={on.closeSheet}>
                    <PhoneGlyph name="bank/close" />
                </button>
                <b className={TC_BANKS.ask}>{view.words.own.sayTo}</b>
                <label className={TC_BANKS.find}>
                    <PhoneGlyph name="bank/bank" />
                    <input
                        type="search"
                        aria-label={view.words.searchBank}
                        placeholder={view.words.own.askBank}
                        value={view.search}
                        onChange={(typed) => on.writeSearch(typed.target.value)}
                    />
                    <PhoneGlyph name="bank/search" />
                </label>
                <ol className={TC_BANKS.list}>
                    {view.directory.map((bank) => (
                        <BankEntryRow
                            key={bank.code}
                            row={TC_BANKS.row}
                            mark={
                                <BankLogo
                                    logo={bank.logo}
                                    statics={view.statics}
                                    part="list"
                                    height={20}
                                    place={TC_BANKS.logo}
                                />
                            }
                            name={bank.short}
                            detail={bank.full}
                            onPress={() => on.pickBank(bank.code)}
                        />
                    ))}
                </ol>
            </section>
        </Fragment>
    )
}
