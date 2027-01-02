import { createHash } from "node:crypto"
import { ZALO_SAMPLE_SHOP } from "./zalo.templates"

const digest = (text: string): Buffer => createHash("sha256").update(text).digest()

/** The base64url SHA-256 of a PKCE verifier. */
export const challengeOf = (verifier: string): string => digest(verifier).toString("base64url")

/** Another id of the same form for a message, the same on every read: the lists use it when they do not share the webhook's. */
export const zaloListedId = (messageId: string): string =>
    digest(`list:${messageId}`).toString("hex").slice(0, messageId.length)

/** A stable nineteen-digit id of a profile, as Zalo's user ids look; every account and every app knows a person by another. */
export const zaloUserId = (scope: "oa" | "app", profileId: string, shopId: string): string => {
    const owner = shopId === ZALO_SAMPLE_SHOP ? "" : `${shopId}:`
    const hex = digest(`${scope}:${owner}${profileId}`).toString("hex").slice(0, 15)
    const number = BigInt(`0x${hex}`)
    const head = scope === "oa" ? "3" : "5"
    return [head, (number % 10n ** 18n).toString().padStart(18, "0")].join("")
}
