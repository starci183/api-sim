import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { VP_BANKS } from "./classNames"

/** What the page of banks is drawn from. */
type BankVpBanksProps = { readonly view: BankView; readonly on: BankActions }

/** The bar: a cross and the name of the page. */
const Top = (props: BankVpBanksProps): ReactElement => (
    <header className={VP_BANKS.top}>
        <button type="button" aria-label={props.view.words.close} onClick={props.on.closeSheet}>
            <PhoneGlyph name="bank/close" />
        </button>
        <b>{props.view.words.own.banksTitle}</b>
    </header>
)

/** VPBank's page of banks: a cross, the grey search and one row a bank with its short name over both names. */
export const BankVpBanks = (props: BankVpBanksProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={VP_BANKS.page}>
                <Top view={view} on={on} />
                <label className={VP_BANKS.find}>
                    <PhoneGlyph name="bank/search" />
                    <input
                        autoComplete="off"
                        aria-label={view.words.searchBank}
                        placeholder={view.words.searchBank}
                        value={view.search}
                        onChange={(typed) => on.writeSearch(typed.target.value)}
                    />
                </label>
                <div className={VP_BANKS.list}>
                    {view.directory.map((entry) => (
                        <button
                            key={entry.code}
                            type="button"
                            className={VP_BANKS.row}
                            onClick={() => on.pickBank(entry.code)}
                        >
                            <BankLogo
                                logo={entry.logo}
                                statics={view.statics}
                                part="list"
                                height={18}
                                place={VP_BANKS.logo}
                            />
                            <b>{entry.short}</b>
                            <small>{`${entry.short} - ${entry.full}`}</small>
                        </button>
                    ))}
                </div>
            </div>
        </Fragment>
    )
}
