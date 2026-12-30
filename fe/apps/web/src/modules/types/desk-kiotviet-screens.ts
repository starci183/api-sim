import type { DeskSkinProps } from "./desk-skin"
import type { DeskJob } from "./desk"
import type { KiotVietMenuHead, KiotVietRecordHead, KiotVietStateData, KiotVietWords } from "./desk-kiotviet"

/** What one list needs: the screen's own props, the store, the app's words and what an unplayed place does. */
export type KiotVietListingProps = {
    readonly view: DeskSkinProps
    readonly data: KiotVietStateData
    readonly words: KiotVietWords
    readonly onUnplayed: () => void
    /** Left out for a list that cannot be searched or sorted. */
    readonly find?: KiotVietFind | undefined
    /** The head of a list reached from the menu: the way back to it and the two tools. */
    readonly head: KiotVietMenuHead
}

/** What a list that can be searched and sorted is told. */
export interface KiotVietFind {
    readonly isSearching: boolean
    readonly openSearch: () => void
    readonly openSort: () => void
}

/** What one record is drawn with: the screen's own props, the store, the app's words and what an unplayed place does. */
export type KiotVietRecordingProps = {
    readonly view: DeskSkinProps
    readonly data: KiotVietStateData
    readonly words: KiotVietWords
    readonly onUnplayed: () => void
    /** The head of a record with a menu: the way back and the button that opens what can be done. */
    readonly headOf: (open: () => void) => KiotVietRecordHead
    /** The job of the open record that has this id, when it is allowed now. */
    readonly jobOf: (id: string) => DeskJob | undefined
    /** Runs or asks for a job of the open record. */
    readonly press: (job: DeskJob | undefined) => void
}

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

/** What a step of the sale needs. */
export type KiotVietStepProps = {
    readonly data: KiotVietStateData
    readonly words: KiotVietWords
    readonly mode: KiotVietSaleMode
    readonly cart: KiotVietCart
    /** What the cart costs. */
    readonly total: string
    readonly isPending: boolean
    readonly onChange: (next: Partial<KiotVietCart>) => void
    readonly onStep: (step: KiotVietSaleStep) => void
    readonly onMode: (mode: KiotVietSaleMode) => void
    readonly onSend: () => void
    readonly onUnplayed: () => void
}
