import type { GoogleSheetTab, GoogleSpreadsheet } from "./google.contracts"

/** A block of cells of one tab; a null end means to the edge of the data. */
export interface GoogleRange {
    /** The tab. */
    readonly tab: GoogleSheetTab
    /** First row, 0 is row 1. */
    readonly top: number
    /** First column, 0 is A. */
    readonly left: number
    /** Last row, or null. */
    readonly bottom: number | null
    /** Last column, or null. */
    readonly right: number | null
}

const CELLS = /^([A-Z]{0,3})(\d*)(?::([A-Z]{0,3})(\d*))?$/i
const LETTERS = 26
const CODE_A = 65

const columnOf = (letters: string): number =>
    [...letters.toUpperCase()].reduce(
        (total, letter) => total * LETTERS + (letter.codePointAt(0) ?? 0) - CODE_A + 1,
        0,
    ) - 1

/** The letters of a column, 0 is A. */
export const columnName = (column: number): string => {
    const head = column >= LETTERS ? columnName(Math.floor(column / LETTERS) - 1) : ""
    return `${head}${String.fromCodePoint(CODE_A + (column % LETTERS))}`
}

const tabNamed = (sheet: GoogleSpreadsheet, name: string): GoogleSheetTab | undefined => {
    const bare = name.startsWith("'") && name.endsWith("'") ? name.slice(1, -1).replaceAll("''", "'") : name
    return sheet.tabs.find((tab) => tab.title === bare)
}

const cellsOf = (tab: GoogleSheetTab, text: string): GoogleRange | null => {
    const found = CELLS.exec(text)
    if (!found) return null
    const [, column = "", row = "", lastColumn, lastRow] = found
    const single = lastColumn === undefined
    // a lone word such as `Sheet9` is a cell only with both a column and a row
    if (single ? column === "" || row === "" : column + row === "" || `${lastColumn}${lastRow ?? ""}` === "")
        return null
    const top = row === "" ? 0 : Number(row) - 1
    const left = column === "" ? 0 : columnOf(column)
    const end = single
        ? { bottom: top, right: left }
        : {
              bottom: lastRow ? Number(lastRow) - 1 : null,
              right: lastColumn ? columnOf(lastColumn) : null,
          }
    // row 0 does not exist, at either end of the range
    return top < 0 || (end.bottom !== null && end.bottom < 0) ? null : { tab, top, left, ...end }
}

/** Reads an A1 range such as `'Tab one'!A1:C3`, a tab name or cells of the first tab; null when it cannot be parsed. */
export const rangeOf = (sheet: GoogleSpreadsheet, text: string): GoogleRange | null => {
    const bang = text.lastIndexOf("!")
    if (bang >= 0) {
        const tab = tabNamed(sheet, text.slice(0, bang))
        return tab ? cellsOf(tab, text.slice(bang + 1)) : null
    }
    const whole = tabNamed(sheet, text)
    if (whole) return { tab: whole, top: 0, left: 0, bottom: null, right: null }
    const first = sheet.tabs[0]
    return first ? cellsOf(first, text) : null
}

/** The A1 text of a block, with the tab name quoted when it needs it. */
export const rangeText = (
    tab: GoogleSheetTab,
    from: readonly [number, number],
    to: readonly [number, number],
): string => {
    const name = /^\w+$/.test(tab.title) ? tab.title : `'${tab.title.replaceAll("'", "''")}'`
    return `${name}!${columnName(from[1])}${from[0] + 1}:${columnName(to[1])}${to[0] + 1}`
}

const trimmed = <T>(list: ReadonlyArray<T>, empty: (item: T) => boolean): Array<T> => {
    let end = list.length
    for (const item of list.toReversed()) {
        if (!empty(item)) break
        end -= 1
    }
    return list.slice(0, end)
}

/** The values of a block as Google returns them: empty cells and rows at the end are left out. */
export const valuesOf = ({ tab, top, left, bottom, right }: GoogleRange): Array<Array<string>> => {
    const rows = tab.rows.slice(top, bottom === null ? tab.rows.length : bottom + 1).map((row) =>
        trimmed(
            Array.from(row.slice(left, right === null ? row.length : right + 1), (cell) => cell ?? ""),
            (cell) => cell === "",
        ),
    )
    return trimmed(rows, (row) => row.length === 0)
}

/** Writes one cell, filling the gap before it with empty ones. */
export const writeCell = (tab: GoogleSheetTab, row: number, column: number, value: string): void => {
    while (tab.rows.length <= row) tab.rows.push([])
    const cells = tab.rows[row] ?? []
    while (cells.length <= column) cells.push("")
    cells[column] = value
}

/** Rows as delimited text, quoted as CSV quotes them. */
export const csvOf = (rows: ReadonlyArray<ReadonlyArray<string>>, separator: string): string =>
    rows
        .map((row) =>
            row.map((cell) => (/["\r\n,\t]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell)).join(separator),
        )
        .join("\r\n")
