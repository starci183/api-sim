import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { filled } from "@/modules/config"
import type { DeskSkinActions, KiotVietWords } from "@/modules/types"
import { KV } from "./classNames"

/** Which place of the tab bar is on, the words, and the way to each place. */
type KiotVietNavProps = {
    readonly on: string
    readonly words: KiotVietWords
    readonly actions: DeskSkinActions
}

/** The five places of the tab bar: the glyph, the word and where each leads. */
const PLACES = [
    { id: "overview", word: "tabOverview", icon: "chart", go: (on: DeskSkinActions) => on.go("overview") },
    { id: "products", word: "tabGoods", icon: "cube", go: (on: DeskSkinActions) => on.openKind("products") },
    { id: "sale", word: "tabSale", icon: "bag", go: (on: DeskSkinActions) => on.go("sale") },
    { id: "invoices", word: "tabInvoices", icon: "page", go: (on: DeskSkinActions) => on.openKind("invoices") },
    { id: "menu", word: "tabMore", icon: "menu", go: (on: DeskSkinActions) => on.go("menu") },
] as const

/** The tab bar of the app. */
export const KiotVietNav = (props: KiotVietNavProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV.tabs}>
            {PLACES.map((place) => (
                <button
                    key={place.id}
                    type="button"
                    className={KV.tab}
                    data-on={place.id === props.on}
                    onClick={() => place.go(props.actions)}
                >
                    <KiotVietGlyph name={place.icon} />
                    {filled(props.words, place.word)}
                </button>
            ))}
        </div>
    </Fragment>
)
