/** One entry of a catalogue: the fields the API answers with, and when it last changed. */
export interface MisaEntry {
    /** The GUID of the entry, the `id` an action names it by. */
    readonly id: string
    /** What an action list shows of it. */
    name: string
    /** The simulated ISO instant of the last change. */
    modifiedAt: string
    /** The documented fields of this catalogue. */
    data: Record<string, unknown>
}

/** An entry that was removed, as `get_dictionary_delete` lists it. */
export interface MisaDeletedEntry {
    /** MISA's id of the removal line. */
    readonly syncdeleteddi_id: string
    /** The id of the removed entry. */
    readonly id: string
    /** The dictionary type of the removed entry. */
    readonly type: number
    /** The branch it belonged to. */
    readonly branch_id: string
    /** When it was removed, ISO. */
    readonly delete_date: string
    /** The entry as it was. */
    readonly data: string
}

/** How far a pushed request is: 0 not booked, 1 booked, 2 being booked, 3 failed. */
export type MisaStatus = 0 | 1 | 2 | 3

/** One voucher the app asked the accountant to make. */
export interface MisaRequest {
    /** The app's `org_refid`, the `id` an action names it by. */
    readonly id: string
    /** The app's document number. */
    orgRefNo: string
    /** MISA's voucher type. */
    voucherType: number
    /** MISA's reference type. */
    refType: number
    /** The company code of the token that sent it. */
    orgCompanyCode: string
    /** The voucher as it was sent. */
    voucher: Record<string, unknown>
    /** 0 not booked, 1 booked, 3 failed. */
    status: MisaStatus
    /** The number the accounting book gave it, once booked. */
    refNoFinance: string
    /** The code of the failure; empty when none. */
    errorCode: string
    /** The failure in words; empty when none. */
    errorMessage: string
    /** When the app first sent it, ISO. */
    createdAt: string
}

/** What one person or company still owes, or is owed. */
export interface MisaDebt {
    /** Who owes or is owed. */
    readonly accountObjectId: string
    /** 0 receivable, 1 payable. */
    readonly side: 0 | 1
    /** The open amount, VND. */
    debtAmount: number
    /** The open amount by invoice, VND. */
    invoiceDebtAmount: number
    /** When it last changed, ISO. */
    modifiedAt: string
}

/** What one warehouse holds of one item. */
export interface MisaStock {
    /** The item held. */
    readonly itemId: string
    /** The warehouse that holds it. */
    readonly stockId: string
    /** How many are held. */
    quantity: number
    /** What they are worth, VND. */
    amount: number
    /** When it last changed, ISO. */
    modifiedAt: string
}

/** A token given out to the app. */
export interface MisaToken {
    /** The token the app sends. */
    readonly accessToken: string
    /** When it stops working, ISO. */
    readonly expiresAt: string
    /** The company code the app connected with. */
    readonly orgCompanyCode: string
    /** False once mode `expired` spoiled it. */
    valid: boolean
}

/** One callback the app was to get, kept for `get_call_back_detail_error`. */
export interface MisaCallback {
    /** When it was made, ISO. */
    readonly at: string
    /** What the callback is about. */
    readonly dataType: number
    /** The company code the app connected with. */
    readonly orgCompanyCode: string
    /** The `data` string as signed. */
    readonly data: string
    /** True when it did not arrive: dropped by the switch, for want of an address, or refused by the app. */
    lost: boolean
}

/** Everything the MISA AMIS simulator holds of one shop. */
export interface MisaStore {
    /** The name of the company the books belong to: the shop's. */
    companyName: string
    /** The code of that company, as the shop set it. */
    companyCode: string
    /** False once the administrator cut the connection in AMIS. */
    connected: boolean
    /** The next processing of a request fails. */
    failNext: boolean
    /** The next callback is lost on the way. */
    loseNext: boolean
    /** The id of the only branch. */
    readonly branchId: string
    /** Customers, vendors and employees: read `data_type` 1. */
    objects: Array<MisaEntry>
    /** Goods and services: read `data_type` 2. */
    items: Array<MisaEntry>
    /** Every other catalogue by its read `data_type`; `group` holds the object groups, which no call reads. */
    others: Record<string, Array<MisaEntry>>
    /** The entries removed, for the sync. */
    deleted: Array<MisaDeletedEntry>
    /** The voucher requests the app sent. */
    requests: Array<MisaRequest>
    /** What is owed, both ways. */
    debts: Array<MisaDebt>
    /** What the warehouse holds. */
    stock: Array<MisaStock>
    /** The tokens given out, the newest last. */
    tokens: Array<MisaToken>
    /** Why the last callback failed, told in the next one; null when it arrived. */
    lastCallbackError: string | null
    /** The callbacks made so far. */
    callbacks: Array<MisaCallback>
    /** The simulated times, in ms, of the calls of the last minute, by token and limit. */
    recentCalls: Record<string, Array<number>>
}
