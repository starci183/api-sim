import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankGlyphs, type BankGlyphName } from "@/components/leaves/BankGlyphs"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { BankAct, BankActions, BankView } from "@/modules/types"

/** One door of a home: its word, its glyph and what it does. */
export type BankDoor = readonly [string, BankGlyphName, BankAct]

/** The doors, and how one of them is painted. */
type BankDoorsProps = {
    readonly view: BankView
    readonly on: BankActions
    readonly doors: ReadonlyArray<BankDoor>
    readonly door: string
}

/** The doors of a row or a grid of a home, each a glyph over its name. */
export const BankDoors = (props: BankDoorsProps): ReactElement => (
    <Fragment reason="external: a bank app">
        {props.doors.map(([name, glyph, act]) => (
            <button key={name} type="button" className={props.door} onClick={() => props.on.act(act)}>
                <GlyphSvg drawing={BankGlyphs[glyph]} />
                {props.view.words.own[name]}
            </button>
        ))}
    </Fragment>
)
