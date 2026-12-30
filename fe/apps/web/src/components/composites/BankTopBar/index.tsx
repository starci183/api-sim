import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankId, BankStep, BankView } from "@/modules/types"
import { BANK_TOP } from "./classNames"

/** What the bar is drawn from, and the screen it stands over. */
type BankTopBarProps = { readonly view: BankView; readonly on: BankActions; readonly step: BankStep | "loading" }

/** One button at a side of the bar: its glyph and what it does. */
type Side = {
    readonly glyph: PhoneGlyphName
    readonly does: "back" | "finish" | "more"
    /** The name of the own word shown in place of the glyph. */
    readonly word?: string
}

const BACK: Side = { glyph: "bank/back", does: "back" }

const HOME: Side = { glyph: "bank/home", does: "finish" }

const FLASH: Side = { glyph: "bank/flash", does: "more" }

const CANCEL: Side = { glyph: "bank/close", does: "finish", word: "cancel" }

const FILTER: Side = { glyph: "bank/funnel", does: "more", word: "filter" }

/** The two sides of the bar where a screen of a bank has more than the way back. */
const SIDES: Readonly<Partial<Record<`${BankId}-${BankStep}`, readonly [Side, Side?]>>> = {
    "bidv-confirm": [BACK, HOME],
    "bidv-scan": [BACK, FLASH],
    "acb-scan": [FLASH, { glyph: "bank/close", does: "back" }],
    "mbbank-scan": [BACK, FLASH],
    "mbbank-history": [BACK, HOME],
    "mbbank-detail": [BACK, HOME],
    "vpbank-scan": [{ glyph: "bank/close", does: "back" }, FLASH],
    "vpbank-confirm": [BACK, CANCEL],
    "vpbank-history": [BACK, FILTER],
    "tpbank-scan": [BACK, FLASH],
    "techcombank-scan": [BACK, FLASH],
    "techcombank-detail": [
        { glyph: "bank/close", does: "back" },
        { glyph: "bank/send", does: "more" },
    ],
}

/** What one button of the bar is drawn from. */
type ButtonProps = { readonly view: BankView; readonly on: BankActions; readonly side: Side }

const SideButton = (props: ButtonProps): ReactElement => {
    const { view, on, side } = props
    const presses: Readonly<Record<Side["does"], () => void>> = {
        back: on.back,
        finish: on.finish,
        more: () => on.act("more"),
    }
    return (
        <Fragment reason="external: a bank app">
            <button
                type="button"
                className={BANK_TOP.side}
                aria-label={side.does === "back" ? view.words.back : view.words.acts.more}
                data-glyph={side.glyph}
                onClick={presses[side.does]}
            >
                {side.word === undefined ? <PhoneGlyph name={side.glyph} /> : view.words.own[side.word]}
            </button>
        </Fragment>
    )
}

/** The bar over a screen under the home: a way back, the screen's name, and what the bank puts at the right. */
export const BankTopBar = (props: BankTopBarProps): ReactElement | null => {
    const { view, on, step } = props
    if (step === "home" || step === "loading") return null
    const [left, right] = SIDES[`${view.theme.id}-${step}`] ?? [BACK]
    return (
        <Fragment reason="external: a bank app">
            <header className={BANK_TOP.bar}>
                <SideButton view={view} on={on} side={left} />
                <h2 className={BANK_TOP.title}>{view.words.own[`title_${step}`] ?? ""}</h2>
                {right === undefined ? null : <SideButton view={view} on={on} side={right} />}
            </header>
        </Fragment>
    )
}
