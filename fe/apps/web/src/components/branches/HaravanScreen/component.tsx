import type { DeskWords } from "@/modules/types"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HARAVAN_UI } from "@/modules/config"
import { HaravanGlyph, type HaravanGlyphName } from "@/components/leaves/HaravanGlyph"

/** The entries of the side menu; `under` names those that stand below the orders. */
const ENTRIES: ReadonlyArray<HaravanEntry> = [
    { id: "home", glyph: "home" },
    { id: "orders", glyph: "orders" },
    { id: "allOrders", under: "orders" },
    { id: "merge", under: "" },
    { id: "drafts", under: "" },
    { id: "abandoned", under: "" },
    { id: "bulk", under: "" },
    { id: "ship", glyph: "ship" },
    { id: "products", glyph: "products" },
    { id: "customers", glyph: "customers" },
    { id: "stock", glyph: "stock" },
    { id: "promo", glyph: "promo" },
    { id: "report", glyph: "report" },
    { id: "marketing", group: true },
    { id: "salesChannels", group: true },
    { id: "config", glyph: "config" },
]

/** One line of the side menu. */
interface HaravanEntry {
    readonly id: string
    readonly glyph?: HaravanGlyphName
    /** The kind it opens below the orders; empty for one that is not played. */
    readonly under?: string
    readonly group?: boolean
}

const LIVE: ReadonlySet<string> = new Set(["orders", "products", "customers", "allOrders"])

const wordOf = (entry: HaravanEntry, say: DeskWords): string =>
    entry.glyph === undefined ? say(entry.id) : say(`rail.${entry.id}`)

/** Props of the side menu. */
interface HaravanSideProps {
    readonly say: DeskWords
    readonly current: string
    readonly isOpen: boolean
    /** How many orders wait to be verified. */
    readonly waiting: number
    readonly onClose: () => void
    readonly onOpen: (kindId: string) => void
    readonly onSoon: () => void
}

/** The grey menu at the left of the admin. */
export const HaravanSide = (props: HaravanSideProps): ReactElement => {
    const t = props.say
    const press = (entry: HaravanEntry): void => {
        props.onClose()
        if (!LIVE.has(entry.id)) return props.onSoon()
        props.onOpen(entry.under ?? entry.id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <nav className={HARAVAN_UI.rail} data-open={props.isOpen}>
                <button type="button" className={HARAVAN_UI.menu} aria-label={t("menuClose")} onClick={props.onClose}>
                    <HaravanGlyph name="close" size={20} />
                </button>
                <button type="button" className={HARAVAN_UI.search} data-off="true" onClick={props.onSoon}>
                    <HaravanGlyph name="search" size={16} />
                    <span className={HARAVAN_UI.grow}>{t("search")}</span>
                    <span>{t("searchKey")}</span>
                </button>
                {ENTRIES.map((entry) =>
                    entry.group === true ? (
                        <span key={entry.id} className={HARAVAN_UI.group}>
                            {t(entry.id)}
                        </span>
                    ) : (
                        <button
                            key={entry.id}
                            type="button"
                            className={HARAVAN_UI.railItem}
                            data-child={entry.glyph === undefined}
                            data-off={!LIVE.has(entry.id)}
                            aria-current={
                                entry.under === props.current || (entry.id === props.current && entry.id !== "orders")
                                    ? "page"
                                    : undefined
                            }
                            onClick={() => press(entry)}
                        >
                            {entry.glyph === undefined ? null : <HaravanGlyph name={entry.glyph} size={16} />}
                            <span className={HARAVAN_UI.grow}>{wordOf(entry, t)}</span>
                            {entry.id === "orders" && props.waiting > 0 ? (
                                <span className={HARAVAN_UI.pill}>{props.waiting}</span>
                            ) : null}
                        </button>
                    ),
                )}
            </nav>
        </Fragment>
    )
}
