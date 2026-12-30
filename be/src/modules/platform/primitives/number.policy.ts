import { createHash } from "node:crypto"

const HEX = 32

/** A number of `digits` digits made from the parts: the same parts always give the same one, and others another. */
export const numberFrom = (digits: number, ...parts: ReadonlyArray<string>): string => {
    const digest = createHash("sha256").update(parts.join("\u0000")).digest("hex")
    return BigInt(`0x${digest.slice(0, HEX)}`)
        .toString()
        .padStart(digits, "0")
        .slice(-digits)
}
