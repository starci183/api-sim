import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import {
    issueApiKey,
    PASSPORT_ACCOUNTS,
    PassportErrorCode,
    type AccountDirectory,
} from "@modules/integrations/passport"
import { CLOCK } from "@modules/platform/clock"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { AccessKeyAuthenticatorService } from "./access-key-authenticator.service"
import { ACCESS_KEY_PREFIX, AccessKeysService } from "./access-keys.service"

const NOW = "2026-01-15T03:00:00.000Z"
const OWNER = "00000000-0000-4000-8000-000000000001"

/** How the key or its account differ from a live one. */
interface Change {
    readonly revokedAt?: Date
    readonly disabled?: boolean
    readonly gone?: boolean
}

const build = async (change: Change = {}) => {
    const issued = issueApiKey({ prefix: ACCESS_KEY_PREFIX })
    const keys = mock<AccessKeysService>()
    keys.record.mockResolvedValue({
        id: issued.id,
        secretSha256: issued.secretSha256,
        revokedAt: change.revokedAt ?? null,
        expiresAt: null,
        scope: { userId: OWNER },
    })
    const accounts = mock<AccountDirectory>()
    accounts.find.mockResolvedValue(
        change.gone ? undefined : { id: OWNER, email: "a@example.test", disabled: change.disabled ?? false },
    )
    const moduleRef = await Test.createTestingModule({
        providers: [
            AccessKeyAuthenticatorService,
            { provide: AccessKeysService, useValue: keys },
            { provide: PASSPORT_ACCOUNTS, useValue: accounts },
            { provide: CLOCK, useValue: new FakeClock(NOW) },
            { provide: LOGGER, useValue: mock<Logger>() },
        ],
    }).compile()
    return { subject: moduleRef.get(AccessKeyAuthenticatorService), keys, id: issued.id, text: issued.key.reveal() }
}

const rejected = { code: PassportErrorCode.ApiKeyRejected }
const door = { kind: "api-key" } as const

describe("AccessKeyAuthenticatorService.authenticate", () => {
    it("answers the owner of a live key and notes the use", async () => {
        const { subject, keys, id, text } = await build()

        await expect(subject.authenticate(door, `Bearer ${text}`)).resolves.toEqual({
            kind: "api-key",
            subject: id,
            workspaceId: OWNER,
        })
        expect(keys.used).toHaveBeenCalledWith(id)
    })

    it("refuses a wrong secret", async () => {
        const { subject, text } = await build()

        await expect(subject.authenticate(door, `Bearer ${text}x`)).rejects.toMatchObject(rejected)
    })

    it.each([
        { name: "a revoked key", change: { revokedAt: new Date(NOW) } },
        { name: "a key of a disabled account", change: { disabled: true } },
        { name: "a key of a deleted account", change: { gone: true } },
    ])("refuses $name", async ({ change }) => {
        const { subject, keys, text } = await build(change)

        await expect(subject.authenticate(door, `Bearer ${text}`)).rejects.toMatchObject(rejected)
        expect(keys.used).not.toHaveBeenCalled()
    })
})
