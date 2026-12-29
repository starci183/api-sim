/** How an invoice or an order stands, as a tag shows it. */
export type KiotVietTag = "done" | "cancelled" | "draft" | "moving"

/** One product on an invoice or an order. */
export interface KiotVietLineData {
    readonly name: string
    readonly unit: string
    readonly barCode: string
    readonly quantity: number
    readonly priceText: string
    readonly totalText: string
}

/** An invoice or an order, already written the way the app writes it. */
export interface KiotVietDocumentData {
    readonly id: string
    readonly code: string
    readonly customer: string
    readonly phone: string
    readonly time: string
    /** The day it belongs to, as the head over a group of rows. */
    readonly day: string
    readonly status: string
    readonly tag: KiotVietTag
    readonly total: number
    readonly totalText: string
    readonly paidText: string
    readonly method: string
    readonly note: string
    readonly branch: string
    readonly seller: string
    readonly lines: ReadonlyArray<KiotVietLineData>
}

/** A customer of the store. */
export interface KiotVietCustomerData {
    readonly id: string
    readonly code: string
    readonly name: string
    readonly phone: string
    readonly address: string
    readonly email: string
    readonly note: string
    readonly groups: string
    /** What the customer has bought, the invoices that stand. */
    readonly boughtText: string
}

/** A product of the store. */
export interface KiotVietProductData {
    readonly id: string
    readonly code: string
    readonly barCode: string
    readonly name: string
    readonly unit: string
    readonly category: string
    readonly price: number
    readonly priceText: string
    readonly onHand: number
}

/** One day of the overview's chart. */
export interface KiotVietDayBar {
    readonly day: string
    readonly total: number
}

/** The sales of today and of the last days. */
export interface KiotVietOverviewData {
    readonly today: string
    readonly count: number
    readonly totalText: string
    readonly bars: ReadonlyArray<KiotVietDayBar>
}

/** The store of one shop as the screens of KiotViet draw it. */
export interface KiotVietStateData {
    /** The shop's name at KiotViet, the store name its app is known by, and its logo (an address, or empty). */
    readonly store: string
    readonly code: string
    readonly logo: string
    readonly branchId: string
    readonly branch: string
    readonly invoices: ReadonlyArray<KiotVietDocumentData>
    readonly orders: ReadonlyArray<KiotVietDocumentData>
    readonly customers: ReadonlyArray<KiotVietCustomerData>
    readonly products: ReadonlyArray<KiotVietProductData>
    readonly overview: KiotVietOverviewData
}

/** The words of the vendor's own app, by key. */
export type KiotVietWords = Readonly<Record<string, string>>

/** A thing of the store with its number and name. */
export interface KiotVietStoreNamed {
    readonly id: string
    readonly name: string
}

/** One line of a stored invoice or order. */
export interface KiotVietStoreLine {
    readonly productId: string
    readonly quantity: number
    readonly price: number
    readonly discount: number
}

/** What a stored invoice and a stored order share. */
export interface KiotVietStoreDocument {
    readonly id: string
    readonly code: string
    readonly branchId: string
    readonly customerId: string | null
    readonly soldById: string
    readonly status: number
    readonly lines: ReadonlyArray<KiotVietStoreLine>
    readonly discount: number
    readonly description: string
    readonly purchaseDate: string
}

/** One payment of a stored invoice. */
export interface KiotVietStorePayment {
    readonly amount: number
    readonly method: "Cash" | "Card" | "Transfer"
}

/** A stored invoice. */
export interface KiotVietStoreInvoice extends KiotVietStoreDocument {
    readonly payments: ReadonlyArray<KiotVietStorePayment>
}

/** A stored order. */
export interface KiotVietStoreOrder extends KiotVietStoreDocument {
    readonly totalPayment: number
}

/** A stored customer. */
export interface KiotVietStoreCustomer extends KiotVietStoreNamed {
    readonly code: string
    readonly contactNumber: string
    readonly address: string
    readonly email: string
    readonly comments: string
    readonly groupIds: ReadonlyArray<string>
}

/** The stock of a product in one branch. */
export interface KiotVietStoreStock {
    readonly branchId: string
    readonly onHand: number
}

/** A stored product. */
export interface KiotVietStoreProduct extends KiotVietStoreNamed {
    readonly code: string
    readonly barCode: string
    readonly unit: string
    readonly categoryId: string
    readonly basePrice: number
    readonly stock: ReadonlyArray<KiotVietStoreStock>
}

/** The shop's account as the stored data shows it. */
export interface KiotVietStoreFront {
    readonly name: string
    readonly logo: string | null
    readonly retailer: string
    readonly branch: string
}

/** The store of one shop as the simulator keeps it, the parts the screens read. */
export interface KiotVietStore {
    readonly front: KiotVietStoreFront
    readonly retailerId: number
    readonly branches: ReadonlyArray<KiotVietStoreNamed>
    readonly users: ReadonlyArray<KiotVietStoreNamed>
    readonly categories: ReadonlyArray<KiotVietStoreNamed>
    readonly groups: ReadonlyArray<KiotVietStoreNamed>
    readonly customers: ReadonlyArray<KiotVietStoreCustomer>
    readonly products: ReadonlyArray<KiotVietStoreProduct>
    readonly invoices: ReadonlyArray<KiotVietStoreInvoice>
    readonly orders: ReadonlyArray<KiotVietStoreOrder>
}

/** The way back from a list reached from the menu. */
export interface KiotVietMenuLeave {
    readonly label: string
    readonly icon: "back"
    readonly go: () => void
}

/** One tool on the right of such a list. */
export interface KiotVietMenuTool {
    readonly label: string
    readonly icon: "search" | "sort"
    /** A place the simulation does not play: greyed, and pressing it says so. */
    readonly isOff: boolean
    readonly onPress: () => void
}

/** The head of a list reached from the menu. */
export interface KiotVietMenuHead {
    readonly leave: KiotVietMenuLeave
    readonly actions: ReadonlyArray<KiotVietMenuTool>
}

/** The head of a record with a menu of what can be done: the way back and the button that opens it. */
export interface KiotVietRecordHead {
    readonly leave: KiotVietMenuLeave
    readonly actions: ReadonlyArray<KiotVietMenuOpener>
}

/** The button that opens the menu of a record. */
export interface KiotVietMenuOpener {
    readonly label: string
    readonly icon: "more"
    readonly onPress: () => void
}
