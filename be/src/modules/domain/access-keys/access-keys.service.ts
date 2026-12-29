import { Injectable } from "@nestjs/common"
import { IsNull, LessThan, LessThanOrEqual, Not, Or, type EntityManager } from "typeorm"
import { IdentitySignInService } from "@modules/domain/identity"
import { InjectClock, type Clock } from "@modules/platform/clock"
import type { Principal } from "@modules/platform/cqrs"
import { InjectEntityManagerOf, returnedRows, rowShape } from "@modules/platform/database"
import { issueApiKey } from "@modules/integrations/passport"
import { accessKeyView } from "./access-key.mapper"
import type {
    AccessKeyLookup,
    AccessKeyPage,
    AccessKeyPageQuery,
    AccessKeyRevoked,
    CreatedAccessKey,
} from "./access-keys.contracts"
import { AccessKeysError, AccessKeysErrorCode } from "./errors/access-keys.error"
import { AccessKeyEntity } from "./persistence/entities"

/** Every key text starts with this, so a leaked key is recognisable. */
export const ACCESS_KEY_PREFIX = "apisim_"
const NAME_MAX = 60
const LIVE_MAX = 10
const PAGE_MAX = 100
/** How many revoked keys of a person stay to be read; the older ones are dropped. */
const REVOKED_KEPT = 20
/** A use is written at most this often, so a busy client does not write on every call. */
const USE_PRECISION_MS = 60_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const isId = rowShape({ id: "string" })

const notFound = (): AccessKeysError => new AccessKeysError({ code: AccessKeysErrorCode.NotFound })

@Injectable()
/** The access keys of people: it makes, lists and revokes them. Every read and write names the owner. */
export class AccessKeysService {
    constructor(
        @InjectEntityManagerOf("core") private readonly entityManager: EntityManager,
        @InjectClock() private readonly clock: Clock,
        private readonly signIn: IdentitySignInService,
    ) {}

    /** The keys of the caller, the newest first. A session that has ended reads none, though its access token still counts. */
    async list(owner: Principal, query: AccessKeyPageQuery): Promise<AccessKeyPage> {
        const limit = Math.min(Math.max(query.limit ?? PAGE_MAX, 1), PAGE_MAX)
        const before = query.cursor === undefined ? undefined : new Date(query.cursor)
        const rows = await this.entityManager.transaction(async (manager) => {
            await this.signIn.holdSession(manager, owner)
            return await manager.find(AccessKeyEntity, {
                where: {
                    userId: owner.id,
                    ...(before === undefined || Number.isNaN(before.getTime()) ? {} : { createdAt: LessThan(before) }),
                },
                order: { createdAt: "DESC" },
                take: limit + 1,
            })
        })
        const items = rows.slice(0, limit).map((row) => accessKeyView(row))
        return { items, nextCursor: rows.length > limit ? (items.at(-1)?.createdAt ?? null) : null }
    }

    /** Makes a key and answers its text, which is stored nowhere. The key outlives the session it is made in, so a session that has ended makes none. */
    async create(owner: Principal, name: string): Promise<CreatedAccessKey> {
        const trimmed = name.trim()
        if (trimmed === "" || trimmed.length > NAME_MAX)
            throw new AccessKeysError({ code: AccessKeysErrorCode.NameInvalid })
        const userId = owner.id
        const now = this.clock.now()
        const issued = issueApiKey({ prefix: ACCESS_KEY_PREFIX })
        return await this.entityManager.transaction(async (manager) => {
            await this.signIn.holdSession(manager, owner)
            await manager.update(AccessKeyEntity, { userId, expiresAt: LessThanOrEqual(now) }, { slot: null })
            const held = await manager.find(AccessKeyEntity, {
                select: { id: true, slot: true },
                where: { userId, slot: Not(IsNull()) },
                take: LIVE_MAX,
            })
            const taken = new Set(held.map((row) => row.slot))
            const slot = Array.from({ length: LIVE_MAX }, (_, index) => index + 1).find((one) => !taken.has(one))
            if (slot === undefined) throw new AccessKeysError({ code: AccessKeysErrorCode.LimitReached })
            const row = {
                id: issued.id,
                userId,
                name: trimmed,
                secretSha256: issued.secretSha256,
                slot,
                createdAt: now,
                lastUsedAt: null,
                revokedAt: null,
                expiresAt: null,
            }
            const inserted = await manager
                .createQueryBuilder(AccessKeyEntity, "key")
                .insert()
                .values(row)
                .orIgnore()
                .returning("id")
                .execute()
            if (returnedRows(inserted.raw, isId).length === 0)
                throw new AccessKeysError({ code: AccessKeysErrorCode.Busy })
            return { ...accessKeyView(row), key: issued.key.reveal() }
        })
    }

    /**
     * Revokes a key of the caller; a key already revoked stays so, and another person's key is not found. A session that has ended revokes
     * none. Of the revoked keys the newest 20 stay.
     */
    async revoke(owner: Principal, id: string): Promise<AccessKeyRevoked> {
        if (!UUID.test(id)) throw notFound()
        const userId = owner.id
        return await this.entityManager.transaction(async (manager): Promise<AccessKeyRevoked> => {
            await this.signIn.holdSession(manager, owner)
            const revoked = await manager.update(
                AccessKeyEntity,
                { id, userId, revokedAt: IsNull() },
                { revokedAt: this.clock.now(), slot: null },
            )
            if ((revoked.affected ?? 0) > 0) await this.dropOldRevoked(manager, userId)
            else {
                const own = await manager.findOne(AccessKeyEntity, { select: { id: true }, where: { id, userId } })
                if (own === null) throw notFound()
            }
            return { status: "ok" }
        })
    }

    private async dropOldRevoked(manager: EntityManager, userId: string): Promise<void> {
        const kept = await manager.find(AccessKeyEntity, {
            select: { id: true, revokedAt: true },
            where: { userId, revokedAt: Not(IsNull()) },
            order: { revokedAt: "DESC" },
            take: REVOKED_KEPT,
        })
        const oldest = kept.length < REVOKED_KEPT ? undefined : kept.at(-1)?.revokedAt
        if (oldest) await manager.delete(AccessKeyEntity, { userId, revokedAt: LessThan(oldest) })
    }

    /** The stored record of a key id, for the verifier; null when there is none. */
    async record(keyId: string): Promise<AccessKeyLookup> {
        if (!UUID.test(keyId)) return null
        const row = await this.entityManager.findOne(AccessKeyEntity, { where: { id: keyId } })
        if (row === null) return null
        return {
            id: row.id,
            secretSha256: row.secretSha256,
            revokedAt: row.revokedAt,
            expiresAt: row.expiresAt,
            scope: { userId: row.userId },
        }
    }

    /** Notes that a verified key was used. */
    async used(keyId: string): Promise<void> {
        const now = this.clock.now()
        const stale = new Date(now.getTime() - USE_PRECISION_MS)
        await this.entityManager.update(
            AccessKeyEntity,
            { id: keyId, lastUsedAt: Or(IsNull(), LessThan(stale)) },
            { lastUsedAt: now },
        )
    }
}
