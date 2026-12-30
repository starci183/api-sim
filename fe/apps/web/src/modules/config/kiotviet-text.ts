/** What names the vendor a desk's state is of. */
interface VendorTagged {
    readonly vendor: string
}

/** What a desk holds: its vendor's state, when it has been read. */
interface VendorDesk<State> {
    readonly state: State | null
}

/** The tag of KiotViet's state. */
interface KiotVietTagged {
    readonly vendor: "kiotviet"
}

const isKiotViet = <State extends VendorTagged>(state: State): state is State & KiotVietTagged =>
    state.vendor === "kiotviet"

/** The parsed store and the app's words, when the desk is KiotViet's. */
export const kiotvietOf = <State extends VendorTagged>(desk: VendorDesk<State>): (State & KiotVietTagged) | null =>
    desk.state !== null && isKiotViet(desk.state) ? desk.state : null

/** Words by their keys. */
type WordsByKey = Readonly<Record<string, string>>

/** The words of the app with a `[name]` mark filled. */
export const filled = (words: WordsByKey, key: string, name = ""): string => (words[key] ?? "").replace("[name]", name)

/** What a typed text finds goods by. */
interface Findable {
    readonly name: string
    readonly code: string
    readonly barCode: string
}

/** Text as it is compared: no accents, no case. */
const plain = (text: string): string =>
    text.normalize("NFD").replaceAll(/\p{M}/gu, "").replaceAll(/[đĐ]/g, "d").toLowerCase().trim()

/** Whether what is typed stands in one of the fields. */
export const matches = (query: string, fields: ReadonlyArray<string>): boolean =>
    fields.some((field) => plain(field).includes(plain(query)))

/** The goods a typed name, code or bar code finds. */
export const productsFound = <Goods extends Findable>(
    products: ReadonlyArray<Goods>,
    query: string,
): ReadonlyArray<Goods> => products.filter((each) => matches(query, [each.name, each.code, each.barCode]))

/** A sum with its thousands parted by commas, as the app writes it. */
export const moneyOf = (value: number): string => {
    const digits = String(value)
    return digits.length <= 3 ? digits : `${moneyOf(Number(digits.slice(0, -3)))},${digits.slice(-3)}`
}
