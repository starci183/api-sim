import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_PAD } from "./classNames"

/** What the number pad is drawn from. */
type BankPadProps = { readonly view: BankView; readonly on: BankActions }

/** The keys, row after row; an empty one holds its place. */
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "delete"]

/** The phone's own number pad under the order; pressing a key keeps the field it types into. */
export const BankPad = (props: BankPadProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_PAD.pad} onMouseDown={(event) => event.preventDefault()}>
            <span className={BANK_PAD.bar}>
                <button type="button" className={BANK_PAD.done} onClick={() => props.on.showPad(false)}>
                    {props.view.words.keyNext}
                </button>
            </span>
            {KEYS.map((key) =>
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
