import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph, type GlyphName } from "@/components/leaves/MisaGlyph"
import type { MisaDeskState } from "@/modules/types"
import { Close, Greyed } from "./pieces"

/** The modules of the app's menu, in its order; only the sales one is played. */
export const MENU: ReadonlyArray<GlyphName> = [
    "ava",
    "overview",
    "cash",
    "bank",
    "buy",
    "sell",
    "invoice",
    "stock",
    "tools",
    "assets",
    "payroll",
    "tax",
    "costing",
]

/** The words of the menu. */
interface NarrowMenuProps {
    readonly words: MisaDeskState["ui"]
}

/** The menu of a narrow window: a button in the head that opens every module over the screen. */
export const NarrowMenu = (props: NarrowMenuProps): ReactElement => {
    const { words } = props
    const [isOpen, setIsOpen] = useState(false)
    return (
        <Fragment reason="external: MISA AMIS">
            <button
                type="button"
                className="misa-top__button misa-narrow"
                aria-label={words("menu")}
                aria-expanded={isOpen}
                onClick={() => setIsOpen(true)}
            >
                <MisaGlyph name="waffle" />
            </button>
            {isOpen ? (
                <div className="misa-full misa-modules">
                    <div className="misa-head">
                        <h2>{words("appName")}</h2>
                        <span className="misa-grow" />
                        <Close label={words("close")} close={() => setIsOpen(false)} />
                    </div>
                    <nav>
                        {MENU.map((id) =>
                            id === "sell" ? (
                                <button key={id} type="button" aria-current="page" onClick={() => setIsOpen(false)}>
                                    <MisaGlyph name={id} />
                                    {words(`menu_${id}`)}
                                </button>
                            ) : (
                                <Greyed
                                    key={id}
                                    look="misa-module-item"
                                    name={words(`menu_${id}`)}
                                    notice={words("greyed")}
                                    glyph={id}
                                    text={words(`menu_${id}`)}
                                />
                            ),
                        )}
                    </nav>
                </div>
            ) : null}
        </Fragment>
    )
}
