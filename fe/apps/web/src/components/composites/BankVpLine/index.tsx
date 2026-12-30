import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankLine, BankView } from "@/modules/types"
import { VP_LINE } from "./classNames"

/** What the opened line is drawn from. */
type BankVpLineProps = { readonly view: BankView; readonly on: BankActions; readonly line: BankLine }

/** The two round buttons at the foot. */
const ASKS: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["contact", "bank/phone"],
    ["query", "bank/chat"],
]

/** VPBank's opened line: its state, the amount with its words, what it was and two ways to ask about it. */
export const BankVpLine = (props: BankVpLineProps): ReactElement => {
    const { view, on, line } = props
    const facts = [
        { name: view.words.holder, value: line.holder },
        { name: view.words.own.target, value: `${line.number} \u00b7 ${line.bank}` },
        { name: view.words.content, value: line.content },
        { name: view.words.reference, value: line.code },
        { name: view.words.time, value: `${line.date} ${line.clock}` },
    ]
    return (
        <Fragment reason="external: a bank app">
            <div className={VP_LINE.page}>
                <span className={VP_LINE.status}>
                    <PhoneGlyph name="bank/check" />
                    {view.words.own.status}
                </span>
                <div className={VP_LINE.sum}>
                    <BankMoney money={line.amount} words={view.words.simulated} />
                    <small>{line.title}</small>
                </div>
                <dl className={VP_LINE.facts}>
                    {facts.map((fact) => (
                        <div key={fact.name}>
                            <dt>{fact.name}</dt>
                            <dd>{fact.value}</dd>
                        </div>
                    ))}
                </dl>
                <span className={VP_LINE.asks}>
                    {ASKS.map(([name, glyph]) => (
                        <button key={name} type="button" onClick={() => on.act("more")}>
                            <PhoneGlyph name={glyph} />
                            {view.words.own[name]}
                        </button>
                    ))}
                </span>
            </div>
        </Fragment>
    )
}
