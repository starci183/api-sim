import type { PhoneScreen } from "./phone"

/** A bank the customer of the preview can pay with. */
export type BankId =
    "vietcombank" | "vietinbank" | "momo" | "cake" | "mbbank" | "techcombank" | "tpbank" | "vpbank" | "acb" | "bidv"

/** Something the home of a bank app offers; only sending, scanning and the history do anything here. */
export type BankAct = "send" | "scan" | "history" | "bill" | "topup" | "save" | "card" | "gift"

/** The kept file of a bank's logo, and the parts of it that are drawn. */
export interface BankLogoData {
    /** Its name below `statics/banks/`. */
    readonly file: string
    readonly width: number
    readonly height: number
    /** The view that shows all of the drawing, without the white margin some files carry. */
    readonly whole: string
    /** The view that shows the mark alone, shapes and colours untouched. */
    readonly mark: string
    /** Whether the file spells the name, so the head of the app shows it instead of mark and name. */
    readonly isFull: boolean
}

/** How one bank writes money: what parts the thousands, and what stands before and after. */
export interface BankMoneyForm {
    readonly group: "," | "."
    readonly before: string
    readonly after: string
}

/** What differs between one bank app and another; the colours are in `bank-phone.fragment.css`. */
export interface BankTheme {
    readonly id: BankId
    readonly name: string
    /** Null where no file of the logo is kept: the name stands in words. */
    readonly logo: BankLogoData | null
    /** How money is written: what parts the thousands, and what stands before and after. */
    readonly money: BankMoneyForm
    /** Which word the app has for the transfer text. */
    readonly words: "content" | "message"
    /** How its home greets: an account card, a hidden balance, a wallet, or accounts on a sheet. */
    /** Whether the head is pale, so the status bar over it takes dark ink. */
    readonly isPaleTop: boolean
    readonly home: "account" | "balance" | "wallet" | "sheet"
    /** What stands at the foot of its home. */
    readonly bar: "none" | "float" | "tabs"
    readonly acts: ReadonlyArray<BankAct>
}

/** One transfer a played person made from the bank app, kept in this browser. */
export interface BankSent {
    /** The bank's own transaction code; it begins with SIM. */
    readonly code: string
    /** When, by the time of api-sim. */
    readonly at: string
    readonly amount: number
    readonly content: string
    readonly holder: string
    readonly bank: string
    readonly number: string
}

/** One transfer, written out. */
export interface BankLine {
    readonly code: string
    readonly holder: string
    readonly bank: string
    readonly number: string
    readonly content: string
    readonly amount: string
    readonly time: string
}

/** A bank account of the shop a transfer can go to. */
export interface BankPayee {
    readonly id: string
    readonly holder: string
    readonly bank: string
    readonly number: string
}

/** Where the person stands in the bank app. */
export type BankStep = "home" | "scan" | "form" | "confirm" | "receipt" | "history"

/** The fixed words of the bank app. */
export interface BankWords {
    readonly back: string
    readonly loading: string
    readonly hello: string
    readonly account: string
    readonly balance: string
    readonly showBalance: string
    readonly recent: string
    readonly banner: string
    readonly transfer: string
    readonly scan: string
    readonly scanHint: string
    readonly useCode: string
    readonly toBank: string
    readonly receiver: string
    readonly number: string
    readonly holder: string
    readonly amount: string
    readonly content: string
    readonly next: string
    readonly short: string
    readonly checkTitle: string
    readonly confirm: string
    readonly receipt: string
    readonly success: string
    readonly bankName: string
    readonly reference: string
    readonly time: string
    readonly done: string
    readonly history: string
    readonly noHistory: string
    readonly change: string
    readonly now: string
    /** The words that say the money is not real. */
    readonly simulated: string
    readonly homeTab: string
    readonly qrCode: string
    readonly nets: string
    readonly more: string
    readonly acts: Readonly<Record<BankAct, string>>
}

/** What the bank app shows. */
export interface BankView {
    readonly theme: BankTheme
    /** Where the pictures of the simulator are served. */
    readonly statics: string
    readonly words: BankWords
    /** The name of the played person; empty when nobody is played. */
    readonly person: string
    readonly payees: ReadonlyArray<BankPayee>
    readonly payee: BankPayee | undefined
    readonly balance: string
    readonly isBalanceShown: boolean
    /** The amount as typed, grouped the way the bank writes it. */
    readonly amount: string
    /** The amount written out as money. */
    readonly money: string
    readonly content: string
    /** The QR code of the shop, as many cells a side, and the dark ones drawn. */
    readonly codeSize: number
    readonly codePath: string
    /** The money the bank writes beside a typed amount. */
    readonly unit: string
    readonly isReady: boolean
    readonly isShort: boolean
    readonly isPending: boolean
    readonly receipt: BankLine | undefined
    /** The newest first. */
    readonly history: ReadonlyArray<BankLine>
}

/** What the bank app reports. */
export interface BankActions {
    readonly back: () => void
    readonly openForm: () => void
    readonly openScan: () => void
    readonly openHistory: () => void
    readonly useScanned: () => void
    readonly choose: (id: string) => void
    readonly writeAmount: (typed: string) => void
    readonly writeContent: (typed: string) => void
    readonly review: () => void
    readonly send: () => void
    readonly finish: () => void
    readonly toggleBalance: () => void
}

/** What the bank app shows, on which screen of which phone. */
export interface BankPhoneView extends BankView {
    readonly screen: PhoneScreen
    readonly stage: BankStep | "loading"
}

/** The banks the played person can pay with, and the one they do. */
export interface BankChoice {
    readonly title: string
    /** Whose choice it is. */
    readonly of: string
    readonly statics: string
    readonly banks: ReadonlyArray<BankTheme>
    readonly chosen: BankId
}
