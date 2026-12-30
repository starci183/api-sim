import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankId, BankSection, BankView } from "@/modules/types"
import { BANK_ACTS } from "./classNames"

/** Which part of the home, and what it is drawn from. */
type BankActsProps = { readonly view: BankView; readonly on: BankActions; readonly section: BankSection }

/** The things one part offers. */
type TilesProps = BankActsProps & { readonly acts: ReadonlyArray<BankAct> }

/** A row or a grid of tiles with their names. */
const Tiles = (props: TilesProps): ReactElement => (
    <div
        className={props.section === "shortcuts" ? BANK_ACTS.shortcuts : BANK_ACTS.acts}
        data-columns={props.section === "shortcuts" ? props.acts.length : props.view.theme.columns}
    >
        {props.acts.map((act) => (
            <button key={act} type="button" className={BANK_ACTS.act} data-act={act} onClick={() => props.on.act(act)}>
                <span className={BANK_ACTS.tile}>
                    <PhoneGlyph name={`bank-act/${act}`} />
                </span>
                {props.view.words.acts[act]}
                {act === "send" && props.view.theme.id === "cake" ? (
                    <small className={BANK_ACTS.fast}>{props.view.words.fast}</small>
                ) : null}
            </button>
        ))}
    </div>
)

/** The head over the grid, where the bank writes one. */
const headingOf = (view: BankView): string | undefined => {
    const headings: Readonly<Partial<Record<BankId, string>>> = {
        vietcombank: view.words.favourites,
        tpbank: view.words.features,
        acb: view.words.features,
        vietinbank: view.words.favourites,
    }
    return headings[view.theme.id]
}

/** One part of the home that offers things to do. */
export const BankActs = (props: BankActsProps): ReactElement => {
    const { section, view, on } = props
    if (section === "pills")
        return (
            <Fragment reason="external: a bank app">
                <div className={BANK_ACTS.pills}>
                    <button type="button" className={BANK_ACTS.pill} onClick={() => on.act("finance")}>
                        {view.words.financeGroups}
                    </button>
                    <button type="button" className={BANK_ACTS.pill} onClick={() => on.act("history")}>
                        {view.words.transferHistory}
                    </button>
                </div>
            </Fragment>
        )
    if (section === "search")
        return (
            <Fragment reason="external: a bank app">
                <button type="button" className={BANK_ACTS.search} onClick={on.openForm}>
                    <PhoneGlyph name="bank/search" />
                    {view.words.findFriend}
                </button>
            </Fragment>
        )
    if (section === "shortcuts")
        return (
            <Fragment reason="external: a bank app">
                <Tiles view={view} on={on} section={section} acts={view.theme.shortcuts} />
            </Fragment>
        )
    const heading = headingOf(view)
    return (
        <Fragment reason="external: a bank app">
            {heading === undefined ? null : (
                <span className={BANK_ACTS.heading}>
                    <b>{heading}</b>
                    <button type="button" onClick={() => on.act("more")}>
                        {view.theme.head === "picture" || view.theme.head === "circles"
                            ? view.words.adjust
                            : view.words.search}
                        {view.theme.head === "picture" ? <PhoneGlyph name="bank/sliders" /> : null}
                    </button>
                </span>
            )}
            <div className={BANK_ACTS.card}>
                <Tiles view={view} on={on} section={section} acts={view.theme.grid} />
                {view.theme.id === "vietinbank" ? (
                    <button type="button" className={BANK_ACTS.link} onClick={() => on.act("more")}>
                        {view.words.allServices}
                    </button>
                ) : null}
            </div>
        </Fragment>
    )
}
