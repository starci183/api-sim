/**
 * What the KiotViet simulator keeps. Ids are texts here, so that the forms of the screen can name them; the API and the
 * webhooks show them as numbers. Instants are ISO texts and are written the vendor's way only on the way out.
 */

/** A token given to the app. */
export interface KiotVietToken {
    /** The bearer value. */
    readonly value: string
    /** The simulated ISO instant it stops working. */
    readonly expiresAt: string
}

/** A branch of the store. */
export interface KiotVietBranch {
    /** Its id. */
    readonly id: string
    /** The code the store shows. */
    readonly code: string
    /** Its name. */
    readonly name: string
    /** Its invented phone number. */
    readonly phone: string
    /** Its e-mail address. */
    readonly email: string
    /** The address. */
    readonly address: string
    /** 1 active, 0 stopped. */
    readonly status: 0 | 1
    /** When it was made. */
    readonly createdDate: string
}

/** A person who works at the store. */
export interface KiotVietUser {
    /** Its id. */
    readonly id: string
    /** The sign-in name. */
    readonly userName: string
    /** Its name. */
    readonly name: string
    /** Its invented phone number. */
    readonly phone: string
    /** When it was made. */
    readonly createdDate: string
}

/** A bank account the store takes transfers on. */
export interface KiotVietBankAccount {
    /** Its id. */
    readonly id: string
    /** The bank. */
    readonly bankName: string
    /** The number of the account. */
    readonly accountNumber: string
    /** When it was made. */
    readonly createdDate: string
}

/** A product category. */
export interface KiotVietCategory {
    /** Its id. */
    readonly id: string
    /** Its name. */
    readonly name: string
}

/** A customer group. */
export interface KiotVietGroup {
    /** Its id. */
    readonly id: string
    /** Its name. */
    readonly name: string
    /** When it was made. */
    readonly createdDate: string
}

/** The fields of a customer a person or an app writes. */
export interface KiotVietCustomerFields {
    /** Its name. */
    name: string
    /** True for a man, false for a woman, null when not said. */
    gender: boolean | null
    /** The day of birth. */
    birthDate: string | null
    /** The phone number. */
    contactNumber: string
    /** The address. */
    address: string
    /** The province and district. */
    locationName: string
    /** The ward. */
    wardName: string
    /** Its e-mail address. */
    email: string
    /** A note of the staff. */
    comments: string
    /** 0 a person, 1 an organisation. */
    type: 0 | 1
    /** The name of the organisation. */
    organization: string | null
    /** The tax code. */
    taxCode: string | null
    /** The groups it belongs to. */
    groupIds: Array<string>
}

/** A customer. */
export interface KiotVietCustomer extends KiotVietCustomerFields {
    /** Its id. */
    readonly id: string
    /** The code the store shows. */
    readonly code: string
    /** When it was made. */
    readonly createdDate: string
    /** When it last changed. */
    modifiedDate: string
}

/** What a product holds at one branch. */
export interface KiotVietStock {
    /** The branch. */
    readonly branchId: string
    /** What is on the shelf. */
    onHand: number
    /** What open orders set aside. */
    reserved: number
    /** What one piece cost the store. */
    readonly cost: number
}

/** A product. */
export interface KiotVietProduct {
    /** Its id. */
    readonly id: string
    /** The code the store shows. */
    readonly code: string
    /** The bar code. */
    readonly barCode: string
    /** Its name. */
    readonly name: string
    /** What one piece is called. */
    readonly unit: string
    /** Its category. */
    readonly categoryId: string
    /** Its price in VND. */
    basePrice: number
    /** Its weight in grams. */
    readonly weight: number
    /** What each branch holds. */
    stock: Array<KiotVietStock>
    /** When it was made. */
    readonly createdDate: string
    /** When it last changed. */
    modifiedDate: string
}

/** One line of an invoice or an order. */
export interface KiotVietLine {
    /** The product. */
    readonly productId: string
    /** How many. */
    readonly quantity: number
    /** The price of one piece. */
    readonly price: number
    /** What is taken off. */
    readonly discount: number
    /** A note on the line. */
    readonly note: string | null
}

/** How money was taken. */
export type KiotVietMethod = "Cash" | "Card" | "Transfer"

/** One receipt on an invoice. */
export interface KiotVietPayment {
    /** Its id. */
    readonly id: string
    /** The code the store shows. */
    readonly code: string
    /** The money in VND. */
    readonly amount: number
    /** How it was paid. */
    readonly method: KiotVietMethod
    /** The bank account it went to, when there is one. */
    readonly accountId: string | null
    /** When the money came. */
    readonly transDate: string
}

/** What an invoice and an order share. */
export interface KiotVietDocument {
    /** Its id. */
    readonly id: string
    /** The code the store shows. */
    readonly code: string
    /** The code and the customer's name, for the lists of the screen. */
    summary: string
    /** The branch. */
    readonly branchId: string
    /** The customer, when one is named. */
    readonly customerId: string | null
    /** The person who sold. */
    soldById: string
    /** The status number of the vendor. */
    status: number
    /** What was bought. */
    lines: Array<KiotVietLine>
    /** What is taken off. */
    readonly discount: number
    /** A note. */
    description: string
    /** When it was bought. */
    readonly purchaseDate: string
    /** When it was made. */
    readonly createdDate: string
    /** When it last changed. */
    modifiedDate: string
}

/** An invoice: a completed sale. */
export interface KiotVietInvoice extends KiotVietDocument {
    /** The order it came from, when it came from one. */
    readonly orderId: string | null
    /** Its receipts. */
    payments: Array<KiotVietPayment>
}

/** An order: not yet sold. */
export interface KiotVietOrder extends KiotVietDocument {
    /** What was paid ahead. */
    totalPayment: number
}

/** One webhook the app registered by call. */
export interface KiotVietRegistration {
    /** Its id. */
    readonly id: string
    /** The event the registration listens to. */
    readonly type: string
    /** Where the webhooks go. */
    readonly url: string
    /** The Base64 text the app sent, or null when it sent none. */
    readonly secret: string | null
    /** False once nothing is sent any more. */
    isActive: boolean
    /** A note. */
    readonly description: string
    /** When it last changed. */
    readonly modifiedDate: string
}

/** The GET calls of the running hour. */
export interface KiotVietReads {
    /** When the running hour began. */
    since: string
    /** How many GET calls it holds. */
    count: number
}

/** What the store shows of the shop, written from the shop's account at KiotViet. */
export interface KiotVietFront {
    /** The shop's name at KiotViet. */
    readonly name: string
    /** The id or address of the logo, or null for none. */
    readonly logo: string | null
    /** What an app sends in the Retailer header. */
    readonly retailer: string
    /** The name of the main branch. */
    readonly branch: string
}

/** Everything one store keeps. */
export interface KiotVietStore {
    /** The shop's account, as the store shows it. */
    front: KiotVietFront
    /** The number of the store. */
    readonly retailerId: number
    /** The tokens that were given. */
    tokens: Array<KiotVietToken>
    /** The GET calls of the running hour. */
    reads: KiotVietReads
    /** The branches. */
    branches: Array<KiotVietBranch>
    /** The staff. */
    users: Array<KiotVietUser>
    /** The bank accounts. */
    bankAccounts: Array<KiotVietBankAccount>
    /** The product categories. */
    categories: Array<KiotVietCategory>
    /** The customer groups. */
    groups: Array<KiotVietGroup>
    /** The customers. */
    customers: Array<KiotVietCustomer>
    /** The goods. */
    products: Array<KiotVietProduct>
    /** The sales. */
    invoices: Array<KiotVietInvoice>
    /** The orders. */
    orders: Array<KiotVietOrder>
    /** The ids of deleted customers, which a list can ask for. */
    removedCustomerIds: Array<string>
    /** The registered webhooks. */
    webhooks: Array<KiotVietRegistration>
}
