import type { DeskSkinView, MisaDeskState, MisaRequestRecord } from "@/modules/types"

const DAY = 10

/** The books behind a screen, or null when the desk is not MISA's. */
export const booksOf = (view: DeskSkinView): MisaDeskState | null =>
    view.desk.state?.vendor === "misa" ? view.desk.state : null

/** Whole dong as MISA writes them: 495.000. */
export const money = (value: number): string => {
    const digits = String(Math.round(value))
    const groups: Array<string> = []
    for (let end = digits.length; end > 0; end -= 3) groups.unshift(digits.slice(Math.max(0, end - 3), end))
    return groups.join(".")
}

/** A quantity as MISA writes it: 3,00. */
export const quantity = (value: number): string => {
    const [whole, part] = value.toFixed(2).split(".")
    return `${money(Number(whole))},${part}`
}

/** 30/12/2026, from an ISO day or instant. */
export const day = (iso: string): string => iso.slice(0, DAY).split("-").toReversed().join("/")

/** The record a row stands for: a voucher's row has its request's id behind `v:`. */
export const requestOf = (state: MisaDeskState, rowId: string): MisaRequestRecord | undefined =>
    state.data.requests.find((request) => request.id === rowId.replace(/^v:/, ""))
