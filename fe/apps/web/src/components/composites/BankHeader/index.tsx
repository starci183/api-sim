import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankStep, BankView } from "@/modules/types"
import { BANK_HEADER } from "./classNames"

/** What the head is drawn from, and the screen it stands over. */
type BankHeaderProps = { readonly view: BankView; readonly on: BankActions; readonly step: BankStep | "loading" }

/** What the logo is drawn from. */
type BrandProps = { readonly view: BankView }

/** The bank's own logo where one is kept, else its name in words. */
const Brand = (props: BrandProps): ReactElement => {
    const { logo, name } = props.view.theme
    return (
        <span className={BANK_HEADER.brand}>
            {logo === null ? null : (
                <BankLogo logo={logo} statics={props.view.statics} part={logo.isFull ? "full" : "mark"} height={24} />
            )}
            {logo?.isFull === true ? null : <b>{name}</b>}
        </span>
    )
}

/** The name on the bar of a screen under the home. */
const titleOf = (step: BankStep, view: BankView): string =>
    ({
        home: view.theme.name,
        scan: view.words.scan,
        form: view.theme.words === "message" ? view.words.toBank : view.words.transfer,
        confirm: view.words.checkTitle,
        receipt: view.words.receipt,
        history: view.words.history,
    })[step]

/** The head of the bank app: the bank on the home, the screen's name and the way back elsewhere. */
export const BankHeader = (props: BankHeaderProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <header className={BANK_HEADER.header}>
            {props.step === "home" || props.step === "loading" ? (
                <>
                    {props.view.theme.home === "sheet" ? (
                        <span className={BANK_HEADER.face} aria-hidden="true">
                            <PhoneGlyph name="bank/user" />
                        </span>
                    ) : null}
                    {props.view.theme.home === "wallet" ? (
                        <span className={BANK_HEADER.search} aria-hidden="true">
                            <PhoneGlyph name="bank/search" />
                        </span>
                    ) : null}
                    <Brand view={props.view} />
                    <span aria-hidden="true">
                        <PhoneGlyph name="bank/bell" />
                    </span>
                </>
            ) : (
                <>
                    <button type="button" aria-label={props.view.words.back} onClick={props.on.back}>
                        <PhoneGlyph name="bank/back" />
                    </button>
                    <h2 className={BANK_HEADER.title}>{titleOf(props.step, props.view)}</h2>
                </>
            )}
        </header>
    </Fragment>
)
