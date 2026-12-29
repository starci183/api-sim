import { fakeIds, mock } from "@starci/jest-preset"
import { IsNull } from "typeorm"
import { AccessKeysService } from "@modules/domain/access-keys"
import { IdentitySignInService, IdentitySignUpService } from "@modules/domain/identity"
import {
    PASSPORT_AUTHENTICATOR,
    type AuthAuthenticator,
    type GoogleProfile,
    type HttpExchange,
} from "@modules/integrations/passport"
import type { Principal } from "@modules/platform/cqrs"
import { callDbFunction } from "@modules/platform/database"
import { useTestWorld } from "../../world/use-test-world"

const PASSWORD = fakeIds().next()

/** What the spec reads of a stored session. */
interface StoredSession {
    readonly id: string
    readonly userId: string
}

/** What the spec reads of a stored account. */
interface StoredAccount {
    readonly encrypted_password: string | null
    readonly email_confirmed_at: Date | null
}

/** The request and the response of a sign-in door, as far as the doors read them. */
const exchange = (email: string): HttpExchange => ({
    req: Object.assign(mock<HttpExchange["req"]>(), {
        body: { email, password: PASSWORD },
        headers: {},
        ip: "127.0.0.1",
    }),
    res: mock<HttpExchange["res"]>(),
})

/** The person Google says owns the address. */
const ownerOf = (email: string): GoogleProfile => ({
    subject: `google-${email}`,
    email,
    emailVerified: true,
    name: "The Owner",
    picture: null,
})

/**
 * Somebody signs up with the address of another person and makes an access key; no mail asks the owner of the address. Then that owner comes
 * in with Google, which verified the address.
 */
describe("an account made with the address of another person", () => {
    const world = useTestWorld({ modules: [] })

    const comeInWithGoogle = (email: string) =>
        world.resolve<AuthAuthenticator>(PASSPORT_AUTHENTICATOR).signInWithGoogle(ownerOf(email))
    const login = (email: string) => world.resolve(IdentitySignInService).login(exchange(email))
    const account = (email: string) =>
        callDbFunction<StoredAccount>(world.db.core, "public.be_auth_user_by_email", [email])
    const linkedTo = (email: string) =>
        callDbFunction(world.db.core, "public.be_auth_user_by_google", [ownerOf(email).subject])
    const sessions = (userId: string) => world.db.core.count("IdentitySessionEntity", { where: { userId } })
    const liveKeys = (userId: string) =>
        world.db.core.count("AccessKeyEntity", { where: { userId, revokedAt: IsNull() } })

    /** The person who signed up first: with a session and an access key. */
    const squat = async (email: string): Promise<Principal> => {
        const { user } = await world
            .resolve(IdentitySignUpService)
            .signup(exchange(email), { email, password: PASSWORD, name: undefined })
        const session = await world.db.core.findOneOrFail<StoredSession>("IdentitySessionEntity", {
            where: { userId: user.id },
        })
        const squatter: Principal = { id: user.id, role: "authenticated", sessionId: session.id }
        await world.resolve(AccessKeysService).create(squatter, "left behind")
        return squatter
    }

    it("leaves nothing of the first person when the owner comes in: no password, no session, no key", async () => {
        const email = "victim@e2e.test"
        const squatter = await squat(email)
        await expect(login(email)).resolves.toMatchObject({ user: { email } })
        await expect(account(email)).resolves.toMatchObject([{ email_confirmed_at: null }])

        await expect(comeInWithGoogle(email)).resolves.toMatchObject({ userId: squatter.id, email })

        const [reclaimed] = await account(email)
        expect(reclaimed?.encrypted_password).toBeNull()
        expect(reclaimed?.email_confirmed_at).toBeInstanceOf(Date)
        await expect(sessions(squatter.id)).resolves.toBe(0)
        await expect(liveKeys(squatter.id)).resolves.toBe(0)
        await expect(login(email)).rejects.toMatchObject({ code: "IDENTITY_INVALID_CREDENTIALS" })
        await expect(world.resolve(AccessKeysService).create(squatter, "again")).rejects.toMatchObject({
            code: "IDENTITY_UNAUTHENTICATED",
        })
    })

    it("changes nothing at all when the sessions cannot be ended", async () => {
        const email = "half@e2e.test"
        const squatter = await squat(email)
        const fault = world.infra.postgresql.connection("core").writeFault("identity_sessions", "delete")

        await fault.install()
        try {
            await expect(comeInWithGoogle(email)).rejects.toBeDefined()
        } finally {
            await fault.restore()
        }

        const [untouched] = await account(email)
        expect(untouched?.encrypted_password).not.toBeNull()
        expect(untouched?.email_confirmed_at).toBeNull()
        await expect(linkedTo(email)).resolves.toEqual([{ be_auth_user_by_google: null }])
        await expect(liveKeys(squatter.id)).resolves.toBe(1)
        await expect(login(email)).resolves.toMatchObject({ user: { email } })
    })
})
