/** Error correction codewords per block, and blocks, of versions 1 to 10 at level M. */
const BLOCKS: ReadonlyArray<readonly [ecc: number, blocks: number]> = [
    [10, 1],
    [16, 1],
    [26, 1],
    [18, 2],
    [24, 2],
    [16, 4],
    [18, 4],
    [22, 4],
    [22, 5],
    [26, 5],
]

/** How many codewords a version holds in all. */
const capacityOf = (version: number): number => {
    const aligned = version >= 2 ? Math.floor(version / 7) + 2 : 0
    const bits = (16 * version + 128) * version + 64 - (aligned === 0 ? 0 : (25 * aligned - 10) * aligned - 55)
    return Math.floor((bits - (version >= 7 ? 36 : 0)) / 8)
}

/** The product of two numbers of the field the code corrects errors in. */
const multiply = (a: number, b: number): number => {
    let product = 0
    for (let bit = 7; bit >= 0; bit -= 1) {
        product = (product << 1) ^ ((product >>> 7) * 0x11d)
        product ^= ((b >>> bit) & 1) * a
    }
    return product
}

/** The error correction codewords of one block. */
const remainderOf = (data: ReadonlyArray<number>, length: number): ReadonlyArray<number> => {
    let generator: Array<number> = [1]
    let root = 1
    for (let at = 0; at < length; at += 1) {
        generator = [...generator, 0].map((term, index) => term ^ multiply(generator[index - 1] ?? 0, root))
        root = multiply(root, 2)
    }
    let rest: Array<number> = Array.from({ length }, () => 0)
    for (const byte of data) {
        const factor = byte ^ (rest[0] ?? 0)
        rest = [...rest.slice(1), 0].map((term, index) => term ^ multiply(generator[index + 1] ?? 0, factor))
    }
    return rest
}

/** The bytes of a text as data codewords of one version, padded to its size; nothing when they do not fit. */
const dataOf = (bytes: ReadonlyArray<number>, version: number): ReadonlyArray<number> | undefined => {
    const [ecc, blocks] = BLOCKS[version - 1] ?? [0, 0]
    const size = capacityOf(version) - ecc * blocks
    const header = `0100${bytes.length.toString(2).padStart(version < 10 ? 8 : 16, "0")}`
    const bits = header + bytes.map((byte) => byte.toString(2).padStart(8, "0")).join("")
    if (bits.length > size * 8) return undefined
    const ended = `${bits}0000`.slice(0, size * 8)
    const whole = Array.from({ length: Math.ceil(ended.length / 8) }, (_, at) =>
        Number.parseInt(ended.slice(at * 8, at * 8 + 8).padEnd(8, "0"), 2),
    )
    return [...whole, ...Array.from({ length: size - whole.length }, (_, at) => (at % 2 === 0 ? 0xec : 0x11))]
}

/** The codewords of each column of the blocks, one block after another. */
const interleave = (blocks: ReadonlyArray<ReadonlyArray<number>>): ReadonlyArray<number> => {
    const longest = Math.max(...blocks.map((block) => block.length))
    return Array.from({ length: longest }, (_, at) => at).flatMap((at) =>
        blocks.flatMap((block) => (at < block.length ? [block[at] ?? 0] : [])),
    )
}

/** A version of the code, and its codewords in the order they are drawn. */
export interface QrCodewords {
    readonly version: number
    readonly codewords: ReadonlyArray<number>
}

/** The smallest version that holds the text, and its codewords. */
export const codewordsOf = (text: string): QrCodewords => {
    const bytes = [...new TextEncoder().encode(text)]
    const version = BLOCKS.findIndex((_, at) => dataOf(bytes, at + 1) !== undefined) + 1
    const data = dataOf(bytes, version) ?? []
    const [ecc, count] = BLOCKS[version - 1] ?? [0, 1]
    const short = Math.floor(data.length / count)
    const longFrom = count - (data.length % count)
    const blocks = Array.from({ length: count }, (_, at) => {
        const start = at * short + Math.max(0, at - longFrom)
        return data.slice(start, start + short + (at >= longFrom ? 1 : 0))
    })
    return { version, codewords: [...interleave(blocks), ...interleave(blocks.map((b) => remainderOf(b, ecc)))] }
}
