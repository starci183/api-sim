import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankEntry, BankView } from "@/modules/types"
import { ACB_BANKS } from "./classNames"

/** What the page of banks is drawn from. */
type BankAcbBanksProps = { readonly view: BankView; readonly on: BankActions }

/** One bank, and what it is drawn from. */
type ItemProps = BankAcbBanksProps & { readonly bank: BankEntry }

/** One bank of the list: its logo on a tile, its short and full name, and the mark of instant transfers. */
const Item = (props: ItemProps): ReactElement => (
    <li>
        <button type="button" className={ACB_BANKS.item} onClick={() => props.on.pickBank(props.bank.code)}>
            <span className={ACB_BANKS.logo} aria-hidden="true">
                {props.bank.logo === null ? (
                    props.bank.short.charAt(0)
                ) : (
                    <BankLogo logo={props.bank.logo} statics={props.view.statics} part="mark" height={22} />
                )}
            </span>
            <span>{`${props.bank.short} - ${props.bank.full}`}</span>
            <PhoneGlyph name="bank/rocket" />
        </button>
    </li>
)

/** ACB's "bank" page: a blue band with the search, then the banks under the letter each begins with. */
export const BankAcbBanks = (props: BankAcbBanksProps): ReactElement => {
    const { view, on } = props
    const sorted = view.directory.toSorted((left, right) => left.short.localeCompare(right.short))
    const letters = [...new Set(sorted.map((bank) => bank.short.charAt(0).toUpperCase()))]
    return (
        <Fragment reason="external: a bank app">
            <div className={ACB_BANKS.page}>
                <span className={ACB_BANKS.top}>
                    <button type="button" aria-label={view.words.back} onClick={on.closeSheet}>
                        <PhoneGlyph name="bank/back" />
                    </button>
                    <b>{view.words.own.banksTitle}</b>
                </span>
                <div className={ACB_BANKS.band}>
                    <label className={ACB_BANKS.find}>
                        <PhoneGlyph name="bank/search" />
                        <input
                            autoComplete="off"
                            placeholder={view.words.searchBank}
                            value={view.search}
                            onChange={(event) => on.writeSearch(event.target.value)}
                        />
                    </label>
                    <span className={ACB_BANKS.note}>
                        <PhoneGlyph name="bank/rocket" />
                        {view.words.own.napas}
                    </span>
                </div>
                <div className={ACB_BANKS.list}>
                    {letters.map((letter) => (
                        <section key={letter}>
                            <b className={ACB_BANKS.letter}>{letter}</b>
                            <ul className={ACB_BANKS.card}>
                                {sorted
                                    .filter((bank) => bank.short.charAt(0).toUpperCase() === letter)
                                    .map((bank) => (
                                        <Item key={bank.code} view={view} on={on} bank={bank} />
                                    ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>
        </Fragment>
    )
}
