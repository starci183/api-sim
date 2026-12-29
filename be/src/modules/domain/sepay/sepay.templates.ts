import { SEPAY_MESSAGES } from "./messages/sepay.messages"
import type { SepayAccount } from "./sepay.contracts"

/** The name of the invented shop whose bank accounts the simulator holds. */
export const SEPAY_SHOP: string = SEPAY_MESSAGES.vi["seed.shop"] ?? ""

/** The two bank accounts of the shop; the numbers are invented. */
export const SEPAY_SEED_ACCOUNTS: ReadonlyArray<Omit<SepayAccount, "balance">> = [
    { id: "1", bank: "Vietcombank", accountNumber: "0000111122", holder: "TIEM MAU", subAccount: null },
    { id: "2", bank: "MBBank", accountNumber: "0000333344", holder: "TIEM MAU", subAccount: "VQRTIEMMAU" },
]

/** One transfer the shop already had before the simulator started. */
export interface SepaySeedTransfer {
    /** The account that took part. */
    readonly accountId: string
    /** How long before the start it happened. */
    readonly agoMs: number
    /** Money in, in VND; zero for money out. */
    readonly amountIn: number
    /** Money out, in VND; zero for money in. */
    readonly amountOut: number
    /** The transfer text. */
    readonly content: string
    /** The payment code in the content, or null. */
    readonly code: string | null
    /** The invented bank reference. */
    readonly reference: string
}

/** The balance of each account before its first sample transfer. */
export const SEPAY_SEED_BALANCES: Readonly<Record<string, number>> = { "1": 5_000_000, "2": 1_200_000 }

/** The sample transfers, the oldest first. */
export const SEPAY_SEED_TRANSFERS: ReadonlyArray<SepaySeedTransfer> = [
    {
        accountId: "1",
        agoMs: 172_800_000,
        amountIn: 350_000,
        amountOut: 0,
        content: "DH1001 thanh toan don hang",
        code: "DH1001",
        reference: "SIM0000000001",
    },
    {
        accountId: "2",
        agoMs: 86_400_000,
        amountIn: 0,
        amountOut: 200_000,
        content: "Tra tien nhap hang",
        code: null,
        reference: "SIM0000000002",
    },
    {
        accountId: "1",
        agoMs: 3_600_000,
        amountIn: 120_000,
        amountOut: 0,
        content: "DH1002 cam on",
        code: "DH1002",
        reference: "SIM0000000003",
    },
]

/** The id of the oldest sample transfer. */
export const SEPAY_FIRST_TRANSACTION_ID = 1001

/** When the sample accounts were opened, in Vietnam time. */
export const SEPAY_ACCOUNT_CREATED_AT = "2025-01-02 09:00:00"

/** What the bank list of SePay says about a bank. */
export interface SepayBankInfo {
    /** The long name of the bank. */
    readonly fullName: string
    /** The BIN number of the bank. */
    readonly bin: string
    /** The short bank code. */
    readonly code: string
}

/** The banks of the sample accounts, by their short name; names and BIN numbers are public. */
export const SEPAY_BANKS: Readonly<Record<string, SepayBankInfo>> = {
    Vietcombank: { fullName: "Joint Stock Commercial Bank for Foreign Trade of Vietnam", bin: "970436", code: "VCB" },
    MBBank: { fullName: "Military Commercial Joint Stock Bank", bin: "970422", code: "MB" },
}
