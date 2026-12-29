import { Test } from "@nestjs/testing"
import { accessKey, ACCESS_KEYS_NOW } from "@tests/fixtures/builders/access-keys.builder"
import { accessKeyView } from "./access-key.mapper"

const SUBJECT: unique symbol = Symbol("domain.access-keys.mapper")

/** The function under test. */
interface Subject {
    readonly accessKeyView: typeof accessKeyView
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { accessKeyView } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("accessKeyView", () => {
    it("shows a key with its times as text and without its hash, owner or place", async () => {
        const subject = await build()

        const view = subject.accessKeyView(accessKey({ lastUsedAt: new Date(ACCESS_KEYS_NOW) }))

        expect(view).toEqual({
            id: "00000000-0000-4000-8000-00000000000a",
            name: "laptop",
            createdAt: ACCESS_KEYS_NOW,
            lastUsedAt: ACCESS_KEYS_NOW,
            revokedAt: null,
            expiresAt: null,
        })
    })
})
