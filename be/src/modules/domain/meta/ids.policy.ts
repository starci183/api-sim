import { createHash } from "node:crypto"

/** A stable 16-digit id made from the parts, as Meta's numeric ids look. */
export const numericId = (...parts: ReadonlyArray<string>): string => {
    const digest = createHash("sha256").update(parts.join("\u0000")).digest("hex")
    const head = 1 + (Number.parseInt(digest.slice(0, 2), 16) % 9)
    const tail = BigInt(`0x${digest.slice(2, 16)}`)
        .toString()
        .padStart(15, "0")
        .slice(-15)
    return `${head}${tail}`
}

/** The id of a person for one Page (PSID), or for the Instagram account of the Page (IGSID). */
export const scopedIdOf = (platform: string, pageId: string, profileId: string): string =>
    numericId(platform, pageId, profileId)
