import type { AccessKeyView } from "./access-keys.contracts"
import type { AccessKeyEntity } from "./persistence/entities"

const instant = (value: Date | null): string | null => (value === null ? null : value.toISOString())

/** The view of a row, without its secret's digest. */
export const accessKeyView = (row: AccessKeyEntity): AccessKeyView => ({
    id: row.id,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: instant(row.lastUsedAt),
    revokedAt: instant(row.revokedAt),
    expiresAt: instant(row.expiresAt),
})
