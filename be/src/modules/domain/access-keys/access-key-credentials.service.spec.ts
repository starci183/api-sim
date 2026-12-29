import { Test } from "@nestjs/testing"
import { fakeTransaction, mockEntityManager } from "@starci/jest-preset"
import { IsNull } from "typeorm"
import { ACCESS_KEYS_NOW, KEY_OWNER } from "@tests/fixtures/builders/access-keys.builder"
import { AccessKeyCredentialsService } from "./access-key-credentials.service"
import { AccessKeyEntity } from "./persistence/entities"

describe("AccessKeyCredentialsService.endAll", () => {
    it("revokes every key of the account that still works, in the transaction it is given and nowhere else", async () => {
        const moduleRef = await Test.createTestingModule({ providers: [AccessKeyCredentialsService] }).compile()
        const transaction = fakeTransaction(mockEntityManager({ update: [AccessKeyEntity, {}] }))
        const now = new Date(ACCESS_KEYS_NOW)

        await transaction.em.transaction((scoped) =>
            moduleRef.get(AccessKeyCredentialsService).endAll(scoped, KEY_OWNER, now),
        )

        const [write] = transaction.committedWrites
        expect(transaction.committedWrites).toHaveLength(1)
        expect(write?.method).toBe("update")
        expect(write?.args.slice(1)).toEqual([
            { userId: KEY_OWNER, revokedAt: IsNull() },
            { revokedAt: now, slot: null },
        ])
    })
})
