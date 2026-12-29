/** A stored access key and the insert chain of its builder, for the specs of the access keys. */
import { builder, mock } from "@starci/jest-preset"
import type { EntityManager, InsertQueryBuilder } from "typeorm"
import type { Principal } from "@modules/platform/cqrs"

/** One row of the access keys table, as the entity of the capability maps it. */
export interface AccessKeyRow {
    id: string
    userId: string
    name: string
    secretSha256: string
    slot: number | null
    createdAt: Date
    lastUsedAt: Date | null
    revokedAt: Date | null
    expiresAt: Date | null
}

/** The time the specs stand at. */
export const ACCESS_KEYS_NOW = "2026-01-15T03:00:00.000Z"
/** The account that owns the sample key. */
export const KEY_OWNER = "00000000-0000-4000-8000-000000000001"
/** The owner, signed in. */
export const KEY_SESSION: Principal = {
    id: KEY_OWNER,
    role: "authenticated",
    sessionId: "00000000-0000-4000-8000-00000000000b",
}
/** Another account, signed in. */
export const STRANGER_SESSION: Principal = {
    id: "00000000-0000-4000-8000-000000000002",
    role: "authenticated",
    sessionId: "00000000-0000-4000-8000-00000000000c",
}
/** The id of the sample key. */
export const KEY_ID = "00000000-0000-4000-8000-00000000000a"

/** A live key of the owner. */
export const accessKey: (overrides?: Partial<AccessKeyRow>) => AccessKeyRow = builder<AccessKeyRow>({
    id: KEY_ID,
    userId: KEY_OWNER,
    name: "laptop",
    secretSha256: "a".repeat(64),
    slot: 1,
    createdAt: new Date(ACCESS_KEYS_NOW),
    lastUsedAt: null,
    revokedAt: null,
    expiresAt: null,
})

type Builder = ReturnType<EntityManager["createQueryBuilder"]>

/** The query builder of `create` and its insert. */
export interface KeyInsertion {
    readonly query: ReturnType<typeof mock<Builder>>
    readonly insert: ReturnType<typeof mock<InsertQueryBuilder<AccessKeyRow>>>
}

/** The query builder of `create`, whose insert answers the ids `raw` says were written. */
export const keyInsertion = (raw: Array<Pick<AccessKeyRow, "id">>): KeyInsertion => {
    const insert = mock<InsertQueryBuilder<AccessKeyRow>>()
    insert.values.mockReturnValue(insert)
    insert.orIgnore.mockReturnValue(insert)
    insert.returning.mockReturnValue(insert)
    insert.execute.mockResolvedValue({ raw, identifiers: [], generatedMaps: [] })
    const query = mock<Builder>()
    query.insert.mockReturnValue(insert)
    return { query: query, insert: insert }
}
