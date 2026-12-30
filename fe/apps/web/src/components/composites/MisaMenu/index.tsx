import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaClose } from "@/components/branches/MisaClose"
import { MisaGreyed } from "@/components/branches/MisaGreyed"
import { MisaGlyph, type GlyphName } from "@/components/leaves/MisaGlyph"
import type { MisaDeskState } from "@/modules/types"

/** The modules of the app's menu, in its order; only the sales one is played. */
const MENU: ReadonlyArray<GlyphName> = [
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
interface MisaMenuProps {
    readonly words: MisaDeskState["ui"]
}

/** The menu of a narrow window: a button in the head that opens every module over the screen. */
export const MisaMenu = (props: MisaMenuProps): ReactElement => {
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
                <div className="misa-full misa-modules" data-home-bar="light">
                    <div className="misa-head">
                        <h2>{words("appName")}</h2>
                        <span className="misa-grow" />
                        <MisaClose label={words("close")} close={() => setIsOpen(false)} />
                    </div>
                    <nav>
                        {MENU.map((id) =>
                            id === "sell" ? (
                                <button key={id} type="button" aria-current="page" onClick={() => setIsOpen(false)}>
                                    <MisaGlyph name={id} />
                                    {words(`menu_${id}`)}
                                </button>
                            ) : (
                                <MisaGreyed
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

/** The words. */
interface MisaMenuRailProps {
    readonly words: MisaDeskState["ui"]
}

/** The folded menu of a wide window. */
export const MisaMenuRail = (props: MisaMenuRailProps): ReactElement => {
    const { words } = props
    return (
        <Fragment reason="external: MISA AMIS">
            <nav className="misa-rail">
                <span className="misa-rail__item">
                    <MisaGlyph name="waffle" />
                </span>
                {["plus" as const, ...MENU].map((id) => {
                    if (id === "sell") {
                        return (
                            <span
                                key={id}
                                className="misa-rail__item misa-rail__item--on"
                                title={words("menu_sell")}
                                aria-current="page"
                            >
                                <MisaGlyph name={id} />
                            </span>
                        )
                    }
                    const look = id === "plus" ? "misa-rail__item misa-rail__item--add" : "misa-rail__item"
                    const name = words(id === "plus" ? "menu_quickAdd" : `menu_${id}`)
                    return <MisaGreyed key={id} look={look} name={name} notice={words("greyed")} glyph={id} />
                })}
            </nav>
        </Fragment>
    )
}
