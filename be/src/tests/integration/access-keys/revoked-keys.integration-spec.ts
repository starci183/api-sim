import { fakeIds, mock } from "@starci/jest-preset"
import { IsNull } from "typeorm"
import { AccessKeysService } from "@modules/domain/access-keys"
import { IdentitySignUpService } from "@modules/domain/identity"
import type { HttpExchange } from "@modules/integrations/passport"
import type { Principal } from "@modules/platform/cqrs"
import { eachInOrder } from "@modules/platform/primitives"
import { useTestWorld } from "../../world/use-test-world"

const EMAIL = "keys@e2e.test"
const PASSWORD = fakeIds().next()

/** What the spec reads of a stored session. */
interface StoredSession {
    readonly id: string
    readonly userId: string
}

/** The request and the response of the sign-up door, as far as the door reads them. */
const exchange: HttpExchange = {
    req: Object.assign(mock<HttpExchange["req"]>(), {
        body: { email: EMAIL, password: PASSWORD },
        headers: {},
        ip: "127.0.0.1",
    }),
    res: mock<HttpExchange["res"]>(),
}

describe("the revoked access keys of a person", () => {
    const world = useTestWorld({ modules: [] })

    const signUp = async (): Promise<Principal> => {
        const { user } = await world
            .resolve(IdentitySignUpService)
            .signup(exchange, { email: EMAIL, password: PASSWORD, name: undefined })
        const session = await world.db.core.findOneOrFail<StoredSession>("IdentitySessionEntity", {
            where: { userId: user.id },
        })
        return { id: user.id, role: "authenticated", sessionId: session.id }
    }

    it("stay up to the newest 20, and a live key stays with them", async () => {
        const person = await signUp()
        const keys = world.resolve(AccessKeysService)
        const { id: live } = await keys.create(person, "in use")
        const made: Array<string> = []
        await eachInOrder(Array.from({ length: 22 }), async () => {
            const { id } = await keys.create(person, "for a moment")
            await keys.revoke(person, id)
            made.push(id)
        })

        const { items } = await keys.list(person, {})
        const stored = await world.db.core.count("AccessKeyEntity", { where: { userId: person.id } })
        const inUse = await world.db.core.count("AccessKeyEntity", { where: { id: live, revokedAt: IsNull() } })

        expect(items.map((key) => key.id)).toEqual([...made.slice(-20).toReversed(), live])
        expect(stored).toBe(21)
        expect(inUse).toBe(1)
    })
})
