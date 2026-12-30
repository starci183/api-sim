import { type KiotVietGlyphName, filled, kiotvietOf } from "@/modules/config"
import type { DeskSkinActions, DeskSkinProps } from "@/modules/types"
import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KiotVietNav } from "@/components/branches/KiotVietNav"
import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { KV } from "./classNames"

/** One entry of the menu; no way there for one the simulation does not play. */
interface Entry {
    readonly id: string
    readonly icon: KiotVietGlyphName
    readonly go?: (on: DeskSkinActions) => void
}

/** One group of the menu. */
interface Group {
    readonly id: string
    readonly entries: ReadonlyArray<Entry>
}

/** The groups of the menu, as the app has them. */
const GROUPS: ReadonlyArray<Group> = [
    {
        id: "trade",
        entries: [
            { id: "sale", icon: "bag", go: (on) => on.go("sale") },
            { id: "invoices", icon: "page", go: (on) => on.openKind("invoices") },
            { id: "orders", icon: "page", go: (on) => on.openKind("orders") },
            { id: "refunds", icon: "undo" },
            { id: "cashbook", icon: "money" },
        ],
    },
    {
        id: "goods",
        entries: [
            { id: "goods", icon: "cube", go: (on) => on.openKind("products") },
            { id: "stocktake", icon: "scan" },
            { id: "receive", icon: "truck", go: (on) => on.openKind("products") },
            { id: "supplierReturns", icon: "supplierReturn" },
            { id: "transfers", icon: "share" },
            { id: "writeOff", icon: "writeOff" },
            { id: "internalUse", icon: "internalUse" },
        ],
    },
    {
        id: "online",
        entries: [
            { id: "onlineSale", icon: "globe" },
            { id: "onlineShop", icon: "shop" },
        ],
    },
    {
        id: "partners",
        entries: [
            { id: "customers", icon: "user", go: (on) => on.openKind("customers") },
            { id: "suppliers", icon: "supplier" },
        ],
    },
]

/** What KiotVietMenu is given. */
type KiotVietMenuProps = DeskSkinProps

/** Every place of the store. */
export const KiotVietMenu = (props: KiotVietMenuProps): ReactElement => {
    const [taps, setTaps] = useState(0)
    const say = (): void => setTaps((was) => was + 1)
    const state = kiotvietOf(props.props.desk)
    if (state === null) return <div className={KV.app} />
    const { data, words } = state
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                <KiotVietBar title={filled(words, "tabMore")} />
                <div className={KV.body}>
                    <div className={KV.card}>
                        <div className={KV.pairs}>
                            <span className={KV.avatar}>
                                {data.logo === "" ? (
                                    data.store.slice(0, 1)
                                ) : (
                                    <svg className={KV.face} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
                                        <image
                                            href={data.logo}
                                            width="36"
                                            height="36"
                                            preserveAspectRatio="xMidYMid slice"
                                        />
                                    </svg>
                                )}
                            </span>
                            <span className={KV.lineMain}>
                                <span className={KV.name}>{data.store}</span>
                                <span className={KV.meta}>{`${data.code} · ${data.branch}`}</span>
                            </span>
                            <KiotVietGlyph name="pen" />
                        </div>
                        <button type="button" data-off="true" onClick={say}>
                            {filled(words, "storeInfo")}
                        </button>
                    </div>
                    {GROUPS.map((group) => (
                        <div key={group.id} className={KV.card}>
                            <span className={KV.cardTitle}>{filled(words, group.id)}</span>
                            <div className={KV.menu}>
                                {group.entries.map((entry) => (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        className={KV.entry}
                                        data-off={entry.go === undefined}
                                        onClick={() => (entry.go === undefined ? say() : entry.go(props.on))}
                                    >
                                        <KiotVietGlyph name={entry.icon} />
                                        {filled(words, entry.id)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                <KiotVietNav on="menu" words={words} actions={props.on} />
                <KiotVietNotice key={taps} message={taps > 0 ? filled(words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
