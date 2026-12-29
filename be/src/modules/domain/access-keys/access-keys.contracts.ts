import type { ApiKeyRecord } from "@modules/integrations/passport"

/** A key as its owner sees it; the secret is not part of it. */
export interface AccessKeyView {
    /** The key id. */
    readonly id: string
    /** The name the owner gave it. */
    readonly name: string
    /** ISO 8601 instant it was made. */
    readonly createdAt: string
    /** ISO 8601 instant of its last use, to the minute; null when never used. */
    readonly lastUsedAt: string | null
    /** ISO 8601 instant it was revoked; null while it is not. */
    readonly revokedAt: string | null
    /** ISO 8601 instant it stops working by itself; null when it has none. */
    readonly expiresAt: string | null
}

/** A key just made: the only answer that carries the key text. */
export interface CreatedAccessKey extends AccessKeyView {
    /** The full key text, `apisim_<id>.<secret>`; it cannot be read again. */
    readonly key: string
}

/** A page of the owner's keys, the newest first. */
export interface AccessKeyPage {
    /** The keys of the page. */
    readonly items: ReadonlyArray<AccessKeyView>
    /** What to send as `cursor` for the next page; null on the last one. */
    readonly nextCursor: string | null
}

/** Which page of the keys. */
export interface AccessKeyPageQuery {
    /** The `nextCursor` of the page before. */
    readonly cursor?: string | undefined
    /** At most this many; 100 when absent. */
    readonly limit?: number | undefined
}

/** A plain yes. */
export interface AccessKeyRevoked {
    /** Always ok. */
    readonly status: "ok"
}

/** What a key belongs to. */
export interface AccessKeyScope {
    /** The account that owns the key. */
    readonly userId: string
}

/** The stored record of a key id as the verifier reads it, or null when there is none. */
export type AccessKeyLookup = ApiKeyRecord<AccessKeyScope> | null
