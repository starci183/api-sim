import { moneyOf } from "@/components/leaves/KiotVietGlyph"
import type { KiotVietStateData, KiotVietWords } from "@/modules/types"

/** Whether the cart becomes an invoice or an order. */
export type KiotVietSaleMode = "sell" | "order"

/** Where the sale stands. */
export type KiotVietSaleStep = "pick" | "cart" | "pay" | "done"

/** What is in the cart: one product, how many, for whom and how it is paid. */
export interface KiotVietCart {
    readonly productId: string
    readonly quantity: number
    readonly customerId: string
    readonly method: string
}

/** The cart before a product is picked. */
export const EMPTY_CART: KiotVietCart = { productId: "", quantity: 1, customerId: "", method: "Cash" }

/** What a step of the sale needs. */
export type KiotVietStepProps = {
    readonly data: KiotVietStateData
    readonly words: KiotVietWords
    readonly mode: KiotVietSaleMode
    readonly cart: KiotVietCart
    readonly isPending: boolean
    readonly onChange: (next: Partial<KiotVietCart>) => void
    readonly onStep: (step: KiotVietSaleStep) => void
    readonly onMode: (mode: KiotVietSaleMode) => void
    readonly onSend: () => void
    readonly onUnplayed: () => void
}

/** What the cart costs. */
export const totalOf = (data: KiotVietStateData, cart: KiotVietCart): string =>
    moneyOf((data.products.find((each) => each.id === cart.productId)?.price ?? 0) * cart.quantity)
