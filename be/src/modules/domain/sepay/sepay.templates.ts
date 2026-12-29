/** The shop whose ids are the fixed ones of the sample. */
export const SEPAY_SAMPLE_SHOP = "tiem-mau"

/** The virtual account number under the sample account that has one, by the key of the account. */
export const SEPAY_SAMPLE_SUB_ACCOUNTS: Readonly<Record<string, string>> = { "2": "VQRTIEMMAU" }

/** The start of a payment code in the transfer text, until the person sets another. */
export const SEPAY_CODE_PREFIX = "DH"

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

/** The banks an account can be at, by their short name; names and BIN numbers are public. */
export const SEPAY_BANKS: Readonly<Record<string, SepayBankInfo>> = {
    Vietcombank: { fullName: "Joint Stock Commercial Bank for Foreign Trade of Vietnam", bin: "970436", code: "VCB" },
    VietinBank: {
        fullName: "Vietnam Joint Stock Commercial Bank for Industry and Trade",
        bin: "970415",
        code: "ICB",
    },
    BIDV: {
        fullName: "Joint Stock Commercial Bank for Investment and Development of Vietnam",
        bin: "970418",
        code: "BIDV",
    },
    Agribank: { fullName: "Vietnam Bank for Agriculture and Rural Development", bin: "970405", code: "VBA" },
    Techcombank: {
        fullName: "Vietnam Technological and Commercial Joint Stock Bank",
        bin: "970407",
        code: "TCB",
    },
    MBBank: { fullName: "Military Commercial Joint Stock Bank", bin: "970422", code: "MB" },
    ACB: { fullName: "Asia Commercial Joint Stock Bank", bin: "970416", code: "ACB" },
    VPBank: { fullName: "Vietnam Prosperity Joint Stock Commercial Bank", bin: "970432", code: "VPB" },
    TPBank: { fullName: "Tien Phong Commercial Joint Stock Bank", bin: "970423", code: "TPB" },
    Sacombank: { fullName: "Saigon Thuong Tin Commercial Joint Stock Bank", bin: "970403", code: "STB" },
}
