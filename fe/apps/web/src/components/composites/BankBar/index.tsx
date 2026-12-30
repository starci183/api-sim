import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankBarItem, BankView } from "@/modules/types"
import { BANK_BAR } from "./classNames"

/** What the foot is drawn from. */
type BankBarProps = { readonly view: BankView; readonly on: BankActions }

/** What one place of the foot is called. */
const nameOf = (item: BankBarItem, view: BankView): string => {
    if (item === "home") return view.theme.id === "momo" ? view.theme.name : view.words.acts.places
    return item === "me" ? view.words.personal : view.words.acts[item]
}

/** The foot of the home, for a bank that has one; the floating one is icons alone. */
export const BankBar = (props: BankBarProps): ReactElement | null => {
    const { kind, items, hasNames, scanName, hasHelp } = props.view.theme.bar
    if (kind === "none") return null
    return (
        <Fragment reason="external: a bank app">
            <nav className={BANK_BAR.bar} data-kind={kind}>
                {items.map((item) => (
                    <button
                        key={item}
                        type="button"
                        className={item === "scan" ? BANK_BAR.middle : BANK_BAR.item}
                        aria-label={nameOf(item, props.view)}
                        data-active={item === "home"}
                        onClick={() =>
                            item === "home" || item === "me" || item === "mine"
                                ? props.on.act("more")
                                : props.on.act(item)
                        }
                    >
                        <PhoneGlyph name={`bank-act/${item}`} />
                        {(kind === "float" && hasNames !== true) || item === "scan" ? null : (
                            <span>{nameOf(item, props.view)}</span>
                        )}
                        {item === "scan" && scanName !== undefined ? (
                            <small className={BANK_BAR.scanName}>{props.view.words[scanName]}</small>
                        ) : null}
                    </button>
                ))}
                {hasHelp === true ? (
                    <button
                        type="button"
                        className={BANK_BAR.help}
                        aria-label={props.view.words.acts.more}
                        onClick={() => props.on.act("more")}
                    >
                        <PhoneGlyph name="bank/chat" />
                    </button>
                ) : null}
            </nav>
        </Fragment>
    )
}
