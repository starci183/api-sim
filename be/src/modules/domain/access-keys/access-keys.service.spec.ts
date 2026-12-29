import { Test } from "@nestjs/testing"
import { FakeClock, fakeTransaction, mockEntityManager } from "@starci/jest-preset"
import { IsNull } from "typeorm"
import {
    accessKey,
    ACCESS_KEYS_NOW,
    KEY_ID,
    KEY_OWNER,
    KEY_STRANGER,
    keyInsertion,
} from "@tests/fixtures/builders/access-keys.builder"
import { CLOCK } from "@modules/platform/clock"
import { CORE_ENTITY_MANAGER } from "@modules/platform/database"
import { ACCESS_KEY_PREFIX, AccessKeysService } from "./access-keys.service"
import { AccessKeysErrorCode } from "./errors/access-keys.error"
import { AccessKeyEntity } from "./persistence/entities"

const build = async () => {
    const entityManager = mockEntityManager()
    entityManager.update.mockResolvedValue({ affected: 1, raw: [], generatedMaps: [] })
    const moduleRef = await Test.createTestingModule({
        providers: [
            AccessKeysService,
            { provide: CORE_ENTITY_MANAGER, useValue: entityManager },
            { provide: CLOCK, useValue: new FakeClock(ACCESS_KEYS_NOW) },
        ],
    }).compile()
    return { keys: moduleRef.get(AccessKeysService), entityManager }
}

describe("AccessKeysService.list", () => {
    it("reads only the caller's keys and never answers a secret", async () => {
        const { keys, entityManager } = await build()
        entityManager.find.mockResolvedValue([accessKey()])

        const page = await keys.list(KEY_STRANGER, {})

        expect(entityManager.find).toHaveBeenCalledWith(
            AccessKeyEntity,
            expect.objectContaining({ where: { userId: KEY_STRANGER } }),
        )
        expect(JSON.stringify(page)).not.toContain("a".repeat(64))
        expect(page.nextCursor).toBeNull()
    })

    it("answers a cursor when more keys follow", async () => {
        const { keys, entityManager } = await build()
        entityManager.find.mockResolvedValue([accessKey(), accessKey({ id: "other" })])

        const page = await keys.list(KEY_OWNER, { limit: 1 })

        expect(page.items).toHaveLength(1)
        expect(page.nextCursor).toBe(ACCESS_KEYS_NOW)
    })
})

describe("AccessKeysService.create", () => {
    it("answers the key once and stores only its hash, in a free place", async () => {
        const { keys, entityManager } = await build()
        fakeTransaction(entityManager)
        const { query, insert } = keyInsertion([{ id: KEY_ID }])
        entityManager.find.mockResolvedValue([accessKey({ slot: 1 })])
        entityManager.createQueryBuilder.mockReturnValue(query)

        const made = await keys.create(KEY_OWNER, "  laptop  ")

        expect(made.key.startsWith(ACCESS_KEY_PREFIX)).toBe(true)
        expect(made.name).toBe("laptop")
        expect(JSON.stringify(insert.values.mock.calls)).not.toContain(made.key.split(".")[1])
        expect(insert.values).toHaveBeenCalledWith(expect.objectContaining({ userId: KEY_OWNER, slot: 2 }))
    })

    it("refuses an eleventh live key", async () => {
        const { keys, entityManager } = await build()
        fakeTransaction(entityManager)
        entityManager.find.mockResolvedValue(Array.from({ length: 10 }, (_, index) => accessKey({ slot: index + 1 })))

        await expect(keys.create(KEY_OWNER, "one more")).rejects.toMatchObject({
            code: AccessKeysErrorCode.LimitReached,
        })
    })

    it("refuses a place taken by a call made at the same time", async () => {
        const { keys, entityManager } = await build()
        fakeTransaction(entityManager)
        entityManager.find.mockResolvedValue([])
        entityManager.createQueryBuilder.mockReturnValue(keyInsertion([]).query)

        await expect(keys.create(KEY_OWNER, "laptop")).rejects.toMatchObject({ code: AccessKeysErrorCode.Busy })
    })

    it.each(["", "   ", "x".repeat(61)])("refuses the name %j", async (name) => {
        const { keys } = await build()

        await expect(keys.create(KEY_OWNER, name)).rejects.toMatchObject({ code: AccessKeysErrorCode.NameInvalid })
    })
})

describe("AccessKeysService.revoke", () => {
    it("revokes a key of the caller and frees its place", async () => {
        const { keys, entityManager } = await build()
        entityManager.update.mockResolvedValue({ affected: 1, raw: [], generatedMaps: [] })

        await expect(keys.revoke(KEY_OWNER, KEY_ID)).resolves.toEqual({ status: "ok" })
        expect(entityManager.update).toHaveBeenCalledWith(
            AccessKeyEntity,
            { id: KEY_ID, userId: KEY_OWNER, revokedAt: IsNull() },
            { revokedAt: new Date(ACCESS_KEYS_NOW), slot: null },
        )
    })

    it("does not find another person's key", async () => {
        const { keys, entityManager } = await build()
        entityManager.update.mockResolvedValue({ affected: 0, raw: [], generatedMaps: [] })
        entityManager.findOne.mockResolvedValue(null)

        await expect(keys.revoke(KEY_STRANGER, KEY_ID)).rejects.toMatchObject({ code: AccessKeysErrorCode.NotFound })
        expect(entityManager.findOne).toHaveBeenCalledWith(
            AccessKeyEntity,
            expect.objectContaining({ where: { id: KEY_ID, userId: KEY_STRANGER } }),
        )
    })

    it("leaves a revoked key of the caller revoked, and knows no other text as an id", async () => {
        const { keys, entityManager } = await build()
        entityManager.update.mockResolvedValue({ affected: 0, raw: [], generatedMaps: [] })
        entityManager.findOne.mockResolvedValue(accessKey({ revokedAt: new Date(ACCESS_KEYS_NOW) }))

        await expect(keys.revoke(KEY_OWNER, KEY_ID)).resolves.toEqual({ status: "ok" })
        await expect(keys.revoke(KEY_OWNER, "nope")).rejects.toMatchObject({ code: AccessKeysErrorCode.NotFound })
    })
})

describe("AccessKeysService.record and used", () => {
    it("answers the stored record with its owner, and null for an unknown id", async () => {
        const { keys, entityManager } = await build()
        entityManager.findOne.mockResolvedValueOnce(accessKey()).mockResolvedValueOnce(null)

        await expect(keys.record(KEY_ID)).resolves.toMatchObject({ id: KEY_ID, scope: { userId: KEY_OWNER } })
        await expect(keys.record(KEY_ID)).resolves.toBeNull()
        await expect(keys.record("nope")).resolves.toBeNull()
    })

    it("writes the time of a use", async () => {
        const { keys, entityManager } = await build()

        await keys.used(KEY_ID)

        expect(entityManager.update).toHaveBeenCalledWith(AccessKeyEntity, expect.objectContaining({ id: KEY_ID }), {
            lastUsedAt: new Date(ACCESS_KEYS_NOW),
        })
    })
})
