import type { KiotVietGlyphName } from "@/components/leaves/KiotVietGlyph"
import type { DeskSkinActions } from "@/modules/types"

/** One entry of the menu; no way there for one the simulation does not play. */
export interface KiotVietEntry {
    readonly id: string
    readonly icon: KiotVietGlyphName
    readonly go?: (on: DeskSkinActions) => void
}

/** One group of the menu. */
export interface KiotVietGroupOfEntries {
    readonly id: string
    readonly entries: ReadonlyArray<KiotVietEntry>
}

/** The groups of the menu, as the app has them. */
export const GROUPS: ReadonlyArray<KiotVietGroupOfEntries> = [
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
