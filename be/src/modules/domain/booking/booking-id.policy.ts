import { createHash } from "node:crypto"

/** A text in the form of a UUID, made from the parts: the same parts always give the same one. */
export const bookingUuid = (...parts: ReadonlyArray<string>): string => {
    const hex = createHash("sha256").update(parts.join("\u0000")).digest("hex")
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
