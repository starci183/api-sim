import { createHash } from "node:crypto"

/** What an id of API v2 names. */
export type SepayReadKind = "transaction" | "account" | "va"

/**
 * The UUID that API v2 knows a record by. It is made from the record's own id, so it stays the same through a restart;
 * the v1 number of a record is no id here.
 */
export const sepayV2Id = (kind: SepayReadKind, shopId: string, id: string | number): string => {
    const hex = createHash("sha256").update(`sepay-v2:${kind}:${shopId}:${id}`).digest("hex")
    const part = (from: number, to: number): string => hex.slice(from, to)
    return `${part(0, 8)}-${part(8, 12)}-4${part(13, 16)}-a${part(17, 20)}-${part(20, 32)}`
}
