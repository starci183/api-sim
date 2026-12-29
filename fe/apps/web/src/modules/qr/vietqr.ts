/** The number NAPAS gives each bank that a shop of the simulator can bank with. */
const BINS: Readonly<Record<string, string>> = {
    vietcombank: "970436",
    vietinbank: "970415",
    mbbank: "970422",
    techcombank: "970407",
    tpbank: "970423",
    vpbank: "970432",
    acb: "970416",
    bidv: "970418",
    agribank: "970405",
    sacombank: "970403",
}

/** One field of the code: its number, the length of its value, the value. */
const field = (id: string, value: string): string => `${id}${String(value.length).padStart(2, "0")}${value}`

/** The check number at the end of the code: CRC-16/CCITT-FALSE. */
const checkOf = (text: string): string => {
    let crc = 0xffff
    for (const byte of new TextEncoder().encode(text)) {
        crc ^= byte << 8
        for (let at = 0; at < 8; at += 1) crc = ((crc << 1) ^ ((crc >>> 15) * 0x1021)) & 0xffff
    }
    return crc.toString(16).toUpperCase().padStart(4, "0")
}

/** What a VietQR of a transfer to an account says. */
export interface VietQrTransfer {
    readonly bank: string
    readonly number: string
    readonly amount: number
    readonly content: string
}

/** The text of the VietQR that pays an amount into an account, with its transfer words. */
export const vietQrOf = (transfer: VietQrTransfer): string => {
    const bin = BINS[transfer.bank.toLowerCase().replaceAll(/[^a-z]/g, "")] ?? BINS["vietcombank"] ?? ""
    const account = field("00", bin) + field("01", transfer.number)
    const merchant = field("00", "A000000727") + field("01", account) + field("02", "QRIBFTTA")
    const body = [
        field("00", "01"),
        field("01", "12"),
        field("38", merchant),
        field("53", "704"),
        field("54", String(transfer.amount)),
        field("58", "VN"),
        field("62", field("08", transfer.content)),
        "6304",
    ].join("")
    return `${body}${checkOf(body)}`
}
