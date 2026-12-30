import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_PAD } from "./classNames"

/** What the number pad is drawn from. */
type BankPadProps = { readonly view: BankView; readonly on: BankActions }

/** The keys, row after row; an empty one holds its place. */
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "delete"]

/** The quick amounts a bank that draws its own pad puts over the keys: what they say and what they type. */
const QUICK = [
    ["100,000", "100000"],
    ["1,000,000", "1000000"],
] as const

/** Once the pad has taken its room, brings the field being typed into back into sight above it. */
const revealField = (pad: HTMLDivElement | null): void => {
    const field = pad === null ? null : document.activeElement
    const shown = field?.closest("label") ?? field
    shown?.scrollIntoView({ block: "nearest" })
}

/**
 * The number pad under the order: the phone's own, or the one a bank draws itself, with quick amounts and three noughts at once.
 * Pressing a key keeps the field it types into.
 */
export const BankPad = (props: BankPadProps): ReactElement => {
    const { form } = props.view.theme.flow
    const isOwn = form === "staged" || form === "floating"
    return (
        <Fragment reason="external: a bank app">
            <div ref={revealField} className={BANK_PAD.pad} onMouseDown={(event) => event.preventDefault()}>
                <span className={BANK_PAD.bar}>
                    <button type="button" className={BANK_PAD.done} onClick={() => props.on.showPad(false)}>
                        {isOwn ? props.view.words.keyDone : props.view.words.keyNext}
                    </button>
                </span>
                {(isOwn ? QUICK : []).map(([label, typed]) => (
                    <button
                        key={typed}
                        type="button"
                        className={BANK_PAD.quick}
                        onClick={() => props.on.writeAmount(typed)}
                    >
                        {label}
                    </button>
                ))}
                {KEYS.map((each) => (isOwn && each === "" ? "000" : each)).map((key) =>
                    key === "" ? (
                        <span key="gap" />
                    ) : (
                        <button
                            key={key}
                            type="button"
                            className={BANK_PAD.key}
                            aria-label={key === "delete" ? props.view.words.back : key}
                            onClick={() => props.on.pressKey(key)}
                        >
                            {key === "delete" ? <PhoneGlyph name="bank/delete" /> : key}
                        </button>
                    ),
                )}
            </div>
        </Fragment>
    )
}
