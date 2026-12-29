import type { PhoneScreen } from "./phone"

/** A bank the customer of the preview can pay with. */
export type BankId =
    "vietcombank" | "vietinbank" | "momo" | "cake" | "mbbank" | "techcombank" | "tpbank" | "vpbank" | "acb" | "bidv"

/** Something a bank app offers; sending, scanning and the history are what the simulator plays. */
export type BankAct =
    | "send"
    | "domestic"
    | "sendBank"
    | "scan"
    | "history"
    | "lookup"
    | "bill"
    | "power"
    | "water"
    | "topup"
    | "data"
    | "save"
    | "loan"
    | "card"
    | "gift"
    | "invest"
    | "advance"
    | "cash"
    | "receive"
    | "pay"
    | "utility"
    | "finance"
    | "explore"
    | "myQr"
    | "more"
    | "places"
    | "pick"

/** One part of the home, in the order a bank stacks them. */
export type BankSection =
    "person" | "account" | "balance" | "pots" | "wallets" | "shortcuts" | "pills" | "search" | "grid" | "recent"

/** One part of the order, in the order a bank asks for them. */
export type BankFormPart =
    | "source"
    | "receiverTitle"
    | "payees"
    | "receiverCard"
    | "bank"
    | "number"
    | "holder"
    | "save"
    | "dealTitle"
    | "amount"
    | "content"
    | "chips"
    | "limit"

/** One place of the foot of a bank app; the one for scanning is the raised one. */
export type BankBarItem = BankAct | "home" | "me"

/** The foot of the home: a full bar, a floating pill, or none. */
export interface BankBarData {
    readonly kind: "none" | "float" | "tabs"
    readonly items: ReadonlyArray<BankBarItem>
}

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

/** What differs between one bank app and another; the colours and shapes are in `bank-phone.fragment.css`. */
export interface BankTheme {
    readonly id: BankId
    readonly name: string
    /** Null where no file of the logo is kept: the name stands in words. */
    readonly logo: BankLogoData | null
    readonly money: BankMoneyForm
    /** Which word the app has for the transfer text. */
    readonly words: "content" | "message"
    /** Whether the head is pale, so the status bar over it takes dark ink. */
    readonly isPaleTop: boolean
    /** Whether the balance stays hidden until the eye is pressed. */
    readonly isHidden: boolean
    /** The head of the home: the bank's name, a greeting, the person's picture and cards, or a large picture. */
    readonly head: "brand" | "greeting" | "profile" | "picture"
    readonly sections: ReadonlyArray<BankSection>
    readonly shortcuts: ReadonlyArray<BankAct>
    readonly grid: ReadonlyArray<BankAct>
    readonly columns: 3 | 4 | 5
    readonly bar: BankBarData
    readonly form: ReadonlyArray<BankFormPart>
    /** What stands under the camera besides the button of the shop's code. */
    readonly scanRow: ReadonlyArray<BankAct>
    /** Whether a list of receivers stands before the order. */
    readonly hasReceivers: boolean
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
    /** What the list calls it. */
    readonly title: string
    /** Money that came in, not money sent. */
    readonly isIn: boolean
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
export type BankStep = "home" | "scan" | "receivers" | "form" | "confirm" | "receipt" | "history"

/** The fixed words of the bank app. */
export interface BankWords {
    readonly back: string
    readonly loading: string
    readonly hello: string
    readonly greeting: string
    readonly account: string
    readonly balance: string
    readonly totalBalance: string
    readonly showBalance: string
    readonly recent: string
    readonly banner: string
    readonly transfer: string
    readonly scan: string
    readonly scanHint: string
    readonly scanBanner: string
    readonly scanName: string
    readonly useCode: string
    readonly toBank: string
    readonly receiver: string
    readonly receiverTitle: string
    readonly newReceiver: string
    readonly paste: string
    readonly contacts: string
    readonly recentTab: string
    readonly ownTab: string
    readonly search: string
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
    readonly simulated: string
    readonly nets: string
    readonly notPlayed: string
    readonly close: string
    readonly save: string
    readonly saveReceiver: string
    readonly dealTitle: string
    readonly limit: string
    readonly templates: string
    readonly pasteWords: string
    readonly pickImage: string
    readonly accountNumber: string
    readonly accountsAndCards: string
    readonly transferHistory: string
    readonly favourites: string
    readonly findAccounts: string
    readonly allServices: string
    readonly personalFinance: string
    readonly myQr: string
    readonly findFriend: string
    readonly financeCentre: string
    readonly wallet: string
    readonly pouch: string
    readonly payLater: string
    readonly rewards: string
    readonly cards: string
    readonly openCard: string
    readonly savings: string
    readonly personal: string
    readonly fast: string
    readonly sourceAccount: string
    readonly features: string
    readonly qr: string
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
    /** The played person's own account, in full and with its head hidden. */
    readonly ownNumber: string
    readonly maskedNumber: string
    /** The typed amount in words, where the bank writes them. */
    readonly spelled: string
    readonly isSaved: boolean
    /** Said over the screen when something not played was pressed. */
    readonly isNoticeShown: boolean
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
    /** Does what a tile of the app says, or says it is not played. */
    readonly act: (act: BankAct) => void
    readonly openForm: () => void
    readonly toggleSaved: () => void
    readonly pasteContent: () => void
    readonly closeNotice: () => void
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
