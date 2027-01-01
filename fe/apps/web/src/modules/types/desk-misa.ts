/** One line of a voucher. */
export interface MisaLine {
    /** Its place on the voucher, from 1: two lines may sell the same item. */
    readonly no: number
    readonly code: string
    readonly name: string
    readonly unit: string
    readonly quantity: number
    readonly unitPrice: number
    readonly amount: number
}

/** One voucher the app asked MISA AMIS to make. */
export interface MisaRequestRecord {
    readonly id: string
    readonly orgRefNo: string
    readonly voucherType: number
    /** 0 not booked, 1 booked, 2 being booked, 3 failed. */
    readonly status: number
    readonly refNoFinance: string
    readonly errorMessage: string
    readonly createdAt: string
    readonly date: string
    readonly customerCode: string
    readonly customerName: string
    readonly address: string
    readonly taxCode: string
    readonly memo: string
    readonly currency: string
    readonly goodsTotal: number
    readonly vatTotal: number
    readonly total: number
    readonly lines: ReadonlyArray<MisaLine>
}

/** One customer or item of the books. */
export interface MisaEntryRecord {
    readonly id: string
    readonly code: string
    readonly name: string
    readonly phone: string
    readonly price: number
    readonly unit: string
}

/** The books as the MISA skin draws them. */
export interface MisaStateData {
    readonly companyName: string
    readonly companyCode: string
    readonly connected: boolean
    readonly requests: ReadonlyArray<MisaRequestRecord>
    readonly customers: ReadonlyArray<MisaEntryRecord>
    readonly items: ReadonlyArray<MisaEntryRecord>
}
