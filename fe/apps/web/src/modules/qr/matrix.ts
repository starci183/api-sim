import { codewordsOf } from "./codewords"

/** A cell of the code: true is dark; undefined is still free for data. */
type Cells = Array<Array<boolean | undefined>>

/** The column and the row of a cell. */
type CellPlace = readonly [number, number]

const set = (cells: Cells, x: number, y: number, isDark: boolean): void => {
    const row = cells[y]
    if (row !== undefined && x >= 0 && x < row.length) row[x] = isDark
}

/** A square ring pattern round a centre: the corner eyes and the small alignment squares. */
const eye = (cells: Cells, centre: CellPlace, reach: number, light: ReadonlyArray<number>): void => {
    for (let dy = -reach; dy <= reach; dy += 1)
        for (let dx = -reach; dx <= reach; dx += 1) {
            const ring = Math.max(Math.abs(dx), Math.abs(dy))
            set(cells, centre[0] + dx, centre[1] + dy, !light.includes(ring))
        }
}

/** The remainder that guards the format and version numbers. */
const guarded = (value: number, bits: number, divisor: number): number => {
    let rest = value
    for (let at = 0; at < bits; at += 1) rest = (rest << 1) ^ ((rest >>> (bits - 1)) * divisor)
    return (value << bits) | rest
}

/** Where a bit of the format stands beside the top left eye, round its corner. */
const besideFirstEye = (at: number): CellPlace => {
    if (at < 6) return [8, at]
    if (at < 8) return [8, at + 1]
    if (at === 8) return [7, 8]
    return [14 - at, 8]
}

/** Level M with mask 0, as written twice beside the eyes. */
const drawFormat = (cells: Cells): void => {
    const size = cells.length
    const format = guarded(0, 10, 0x537) ^ 0x5412
    const bit = (at: number): boolean => ((format >>> at) & 1) === 1
    for (let at = 0; at < 15; at += 1) {
        const [x, y] = besideFirstEye(at)
        set(cells, x, y, bit(at))
        if (at < 8) set(cells, size - 1 - at, 8, bit(at))
        else set(cells, 8, size - 15 + at, bit(at))
    }
    set(cells, 8, size - 8, true)
}

/** The columns, and the rows, on which the small alignment squares of a version stand. */
const alignmentOf = (version: number, size: number): ReadonlyArray<number> => {
    if (version < 2) return []
    return version < 7 ? [6, size - 7] : [6, (size - 1) / 2, size - 7]
}

/** The three corner eyes and the small squares between them. */
const drawEyes = (cells: Cells, version: number): void => {
    const size = cells.length
    const corners: ReadonlyArray<CellPlace> = [
        [3, 3],
        [size - 4, 3],
        [3, size - 4],
    ]
    for (const centre of corners) eye(cells, centre, 4, [2, 4])
    const places = alignmentOf(version, size)
    const last = places.at(-1)
    for (const x of places)
        for (const y of places) {
            const isOnEye = (x === 6 && (y === 6 || y === last)) || (x === last && y === 6)
            if (!isOnEye) eye(cells, [x, y], 2, [1])
        }
}

/** Everything of a version that does not depend on the text. */
const frameOf = (version: number): Cells => {
    const size = 17 + 4 * version
    const cells: Cells = Array.from({ length: size }, () => Array.from({ length: size }, () => undefined))
    for (let at = 0; at < size; at += 1) {
        set(cells, 6, at, at % 2 === 0)
        set(cells, at, 6, at % 2 === 0)
    }
    drawEyes(cells, version)
    drawFormat(cells)
    if (version >= 7) {
        const number = guarded(version, 12, 0x1f25)
        for (let at = 0; at < 18; at += 1) {
            const isDark = ((number >>> at) & 1) === 1
            set(cells, size - 11 + (at % 3), Math.floor(at / 3), isDark)
            set(cells, Math.floor(at / 3), size - 11 + (at % 3), isDark)
        }
    }
    return cells
}

/** The places of the data, in the order they are filled: two columns at a time from the right, up then down. */
const placesOf = (cells: Cells): ReadonlyArray<CellPlace> => {
    const size = cells.length
    const places: Array<CellPlace> = []
    for (let right = size - 1; right > 0; right -= 2) {
        const column = right <= 6 ? right - 1 : right
        const isUp = ((column + 1) & 2) === 0
        for (let step = 0; step < size; step += 1) {
            const y = isUp ? size - 1 - step : step
            for (const x of [column, column - 1]) if (cells[y]?.[x] === undefined) places.push([x, y])
        }
    }
    return places
}

/** The cells of the QR code of a text, row by row, true for dark. */
export const qrCellsOf = (text: string): ReadonlyArray<ReadonlyArray<boolean>> => {
    const { version, codewords } = codewordsOf(text)
    const cells = frameOf(version)
    placesOf(cells).forEach(([x, y], at) => {
        const isDark = (((codewords[at >>> 3] ?? 0) >>> (7 - (at & 7))) & 1) === 1
        set(cells, x, y, isDark !== ((x + y) % 2 === 0))
    })
    return cells.map((row) => row.map((cell) => cell === true))
}
