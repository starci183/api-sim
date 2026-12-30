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
    | "tickets"
    | "openSave"
    | "dataTopup"
    | "mobile"
    | "products"
    | "settings"
    | "community"
    | "fastLoan"
    | "payLaterWallet"
    | "loanPay"
    | "movie"
    | "travel"
    | "deals"
    | "mine"
    | "cardTopup"
    | "bills"
    | "globalx"
    | "fund"
    | "savingsService"
    | "buyData"
    | "hotel"
    | "lucky"
    | "tuition"
    | "loanProducts"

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
    | "sourceCard"
    | "bankPick"
    | "account"
    | "name"
    | "category"

/** One place of the foot of a bank app; the one for scanning is the raised one. */
export type BankBarItem = BankAct | "home" | "me"

/** The foot of the home: a full bar, a floating pill, or none. */
export interface BankBarData {
    readonly kind: "none" | "float" | "tabs"
    readonly items: ReadonlyArray<BankBarItem>
    /** Whether the names stand under the icons of a floating bar. */
    readonly hasNames?: boolean
    /** Whether a round button for help is cut into its right end. */
    readonly hasHelp?: boolean
    /** The words under the raised button for scanning, where the bank names it. */
    readonly scanName?: "scanAll" | "scanShort"
}

/** Which shape the screens after the home take in a bank. */
export interface BankFlow {
    /** The order comes filled with the shop's account, or empty and the person picks the bank and types the number. */
    readonly form:
        | "filled"
        | "picked"
        | "staged"
        | "banner"
        | "floating"
        | "stacked"
        | "sectioned"
        | "carded"
        | "underlined"
        | "sentence"
        | "chat"
    readonly check:
        | "cards"
        | "rows"
        | "parties"
        | "sheet"
        | "summary"
        | "listed"
        | "blocks"
        | "framed"
        | "paired"
        | "overlay"
        | "spoken"
    readonly history: "list" | "account" | "tabbed" | "days" | "notices" | "statement" | "lined" | "dated" | "talked"
    readonly scan: "frame" | "camera" | "zoom" | "lens" | "viewfinder"
    /** A home drawn as one piece, where the sections of the shared home do not make it. */
    readonly home?: "skyline" | "tiles" | "blue" | "green" | "seasonal" | "purple"
    /** One line opened over the history, where it is not the shared page of one line. */
    readonly detail?: "drawer" | "page" | "card" | "status" | "risen" | "bubble"
    /** The list of banks as a page of the bank's own, where it is not the shared sheet. */
    readonly banks?: "lettered" | "rows" | "asked"
    /** A bar of the bank's own over its screens, in place of the shared head; the receipt keeps the shared one. */
    readonly top?: "bar"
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
    readonly group: "," | "." | " "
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
    /** Whether the head over the receipt is dark, so the status bar over it takes white ink. */
    readonly isDarkReceipt?: boolean
    /** Whether the balance stays hidden until the eye is pressed. */
    readonly isHidden: boolean
    /** The head of the home: the bank's name, a greeting, the person's picture and cards, or a large picture. */
    readonly head: "brand" | "greeting" | "profile" | "picture" | "circles" | "search" | "switch"
    readonly sections: ReadonlyArray<BankSection>
    readonly shortcuts: ReadonlyArray<BankAct>
    readonly grid: ReadonlyArray<BankAct>
    readonly columns: 3 | 4 | 5
    readonly bar: BankBarData
    readonly form: ReadonlyArray<BankFormPart>
    readonly flow: BankFlow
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
    /** The day, written out. */
    readonly date: string
    /** The time of day with its seconds. */
    readonly clock: string
    /** What the account held after it. */
    readonly after: string
}

/** The transfers of one day. */
export interface BankDay {
    readonly date: string
    readonly lines: ReadonlyArray<BankLine>
}

/** A bank of the list a receiver's bank is picked from. */
export interface BankEntry {
    readonly code: string
    readonly short: string
    readonly full: string
    /** Its logo, where a file of it is kept. */
    readonly logo: BankLogoData | null
}

/** Which sheet stands over the order. */
export type BankSheetKind = "banks" | "contacts"

/** Which transfers the history lists. */
export type BankTab = "all" | "in" | "out"

/** A bank account of the shop a transfer can go to. */
export interface BankListedPayee extends BankPayee {
    /** The logo of the bank of the account, where one is kept. */
    readonly logo: BankLogoData | null
}

/** A receiver as the shop's account says it. */
export interface BankPayee {
    readonly id: string
    readonly holder: string
    readonly bank: string
    readonly number: string
}

/** Where the person stands in the bank app. */
export type BankStep =
    "home" | "scan" | "receivers" | "receiver" | "form" | "confirm" | "receipt" | "history" | "detail"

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
    readonly recentReceivers: string
    readonly personalTab: string
    readonly businessTab: string
    readonly mainAccount: string
    readonly loanCard: string
    readonly sendTo: string
    readonly toCake: string
    readonly toCakeHint: string
    readonly toOther: string
    readonly toOtherHint: string
    readonly toCard: string
    readonly toCardHint: string
    readonly byAi: string
    readonly byAiHint: string
    readonly sendToNumber: string
    readonly receivingBank: string
    readonly numberField: string
    readonly available: string
    readonly noteField: string
    readonly noteRule: string
    readonly quickBreakfast: string
    readonly quickLunch: string
    readonly quickDinner: string
    readonly quickCoffee: string
    readonly summary: string
    readonly receivingAccount: string
    readonly dealType: string
    readonly dealFast: string
    readonly searchService: string
    readonly bankSend: string
    readonly bankTitle: string
    readonly payCheck: string
    readonly sendCard: string
    readonly receiverName: string
    readonly accountOrCard: string
    readonly amountSend: string
    readonly collectNote: string
    readonly payNow: string
    readonly total: string
    readonly popularBanks: string
    readonly findBank: string
    readonly pasteShort: string
    readonly savedReceivers: string
    readonly templatesTab: string
    readonly offers: string
    readonly chooseCode: string
    readonly scanTitle: string
    readonly scanAll: string
    readonly advanced: string
    readonly payQr: string
    readonly scanTab: string
    readonly receiveQrTab: string
    readonly paidName: string
    readonly cardNumberShort: string
    readonly financeGroups: string
    readonly member: string
    readonly toReceiver: string
    readonly transferInfo: string
    readonly source: string
    readonly napas: string
    readonly cardNumber: string
    readonly accountAlias: string
    readonly suggestedBanks: string
    readonly sameSystem: string
    readonly fastTag: string
    readonly confirmTitle: string
    readonly confirmAll: string
    readonly checkCarefully: string
    readonly keyDone: string
    readonly tabFunctions: string
    readonly tabHistoryShort: string
    readonly tabInfo: string
    readonly recentDeals: string
    readonly twoWeeks: string
    readonly oneMonth: string
    readonly custom: string
    readonly scanShort: string
    readonly categoryFood: string
    readonly categoryBills: string
    readonly categoryTravel: string
    readonly wordmark: string
    readonly rank: string
    readonly adjust: string
    readonly copy: string
    readonly chooseBank: string
    readonly searchBank: string
    readonly chooseAccount: string
    readonly receiverAccount: string
    readonly nickname: string
    readonly enterAmount: string
    readonly category: string
    readonly categoryHint: string
    readonly reviewInfo: string
    readonly method: string
    readonly methodValue: string
    readonly fee: string
    readonly free: string
    readonly auth: string
    readonly authValue: string
    readonly paymentAccount: string
    readonly moreSearch: string
    readonly tabAll: string
    readonly tabIn: string
    readonly tabOut: string
    readonly detailTitle: string
    readonly dateTx: string
    readonly paidAmount: string
    readonly contentTx: string
    readonly atmHelp: string
    readonly receiveQr: string
    readonly country: string
    readonly keyNext: string
    readonly call: string
    readonly sourceBalance: string
    readonly qr: string
    readonly acts: Readonly<Record<BankAct, string>>
    /** The words only one bank writes, by name; empty for a bank that has none. */
    readonly own: Readonly<Record<string, string>>
}

/** What the bank app shows. */
export interface BankView {
    /** The name on the bar of the screen. */
    readonly title: string
    readonly theme: BankTheme
    /** Where the pictures of the simulator are served. */
    readonly statics: string
    readonly words: BankWords
    /** The name of the played person; empty when nobody is played. */
    readonly person: string
    readonly payees: ReadonlyArray<BankListedPayee>
    readonly payee: BankListedPayee | undefined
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
    /** The banks to pick from, narrowed by what was searched. */
    readonly directory: ReadonlyArray<BankEntry>
    readonly picked: BankEntry | undefined
    readonly search: string
    /** The receiver's number as typed. */
    readonly typed: string
    readonly sheet: BankSheetKind | undefined
    /** Whether the number pad is up. */
    readonly isPadUp: boolean
    readonly tab: BankTab
    /** The one transfer opened from the history. */
    readonly detail: BankLine | undefined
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
    /** The tabs of a history that splits money in and out, with their names. */
    readonly tabs: ReadonlyArray<readonly [BankTab, string]>
    /** The history, under the day each line was made. */
    readonly days: ReadonlyArray<BankDay>
    /** Today, day and time with seconds, by the time of api-sim. */
    readonly today: string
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
    readonly openSheet: (sheet: BankSheetKind) => void
    readonly closeSheet: () => void
    readonly writeSearch: (typed: string) => void
    readonly pickBank: (code: string) => void
    readonly writeNumber: (typed: string) => void
    readonly clearAmount: () => void
    readonly showPad: (isUp: boolean) => void
    readonly pressKey: (key: string) => void
    readonly chooseTab: (tab: BankTab) => void
    readonly openLine: (code: string) => void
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

/** What one bank writes its own way: words that replace the shared ones and words only it has, and names of its things. */
export interface BankOwnWords {
    readonly words?: Readonly<Record<string, string>>
    readonly acts?: Readonly<Partial<BankWords["acts"]>>
}
