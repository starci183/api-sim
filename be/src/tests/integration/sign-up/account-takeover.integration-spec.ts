import { fakeIds, mock } from "@starci/jest-preset"
import { IsNull, type EntityManager } from "typeorm"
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

/** What the spec reads of the profile of an account. */
interface StoredProfile {
    readonly meta: Readonly<Record<string, unknown>>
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

/** The profile an account shows. */
const profile = (core: EntityManager, userId: string) =>
    callDbFunction<StoredProfile>(core, "public.be_auth_user_by_id", [userId])
/** The account the Google identity of an address is linked to. */
const linkedTo = (core: EntityManager, email: string) =>
    callDbFunction(core, "public.be_auth_user_by_google", [ownerOf(email).subject])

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
    const sessions = (userId: string) => world.db.core.count("IdentitySessionEntity", { where: { userId } })
    const liveKeys = (userId: string) =>
        world.db.core.count("AccessKeyEntity", { where: { userId, revokedAt: IsNull() } })

    /** The person who signed up first: with a session and an access key. */
    const squat = async (email: string): Promise<Principal> => {
        const { user } = await world
            .resolve(IdentitySignUpService)
            .signup(exchange(email), { email, password: PASSWORD, name: "A Stranger" })
        const session = await world.db.core.findOneOrFail<StoredSession>("IdentitySessionEntity", {
            where: { userId: user.id },
        })
        const squatter: Principal = { id: user.id, role: "authenticated", sessionId: session.id }
        await world.resolve(AccessKeysService).create(squatter, "left behind")
        return squatter
    }

    it("leaves nothing of the first person when the owner comes in: no password, no name, no session, no key", async () => {
        const email = "victim@e2e.test"
        const squatter = await squat(email)
        await expect(login(email)).resolves.toMatchObject({ user: { email } })
        await expect(account(email)).resolves.toMatchObject([{ email_confirmed_at: null }])

        await expect(comeInWithGoogle(email)).resolves.toMatchObject({ userId: squatter.id, email })

        const [reclaimed] = await account(email)
        expect(reclaimed?.encrypted_password).toBeNull()
        expect(reclaimed?.email_confirmed_at).toBeInstanceOf(Date)
        await expect(profile(world.db.core, squatter.id)).resolves.toMatchObject([
            { meta: { full_name: "The Owner", name: "The Owner" } },
        ])
        await expect(sessions(squatter.id)).resolves.toBe(0)
        await expect(liveKeys(squatter.id)).resolves.toBe(0)
        await expect(login(email)).rejects.toMatchObject({ code: "IDENTITY_INVALID_CREDENTIALS" })
        const keys = world.resolve(AccessKeysService)
        const ended = { code: "IDENTITY_UNAUTHENTICATED" }
        await expect(keys.create(squatter, "again")).rejects.toMatchObject(ended)
        await expect(keys.list(squatter, {})).rejects.toMatchObject(ended)
        await expect(keys.revoke(squatter, squatter.id)).rejects.toMatchObject(ended)
    })

    it("refuses an address that is not listed before anything is written", async () => {
        const email = "unlisted@e2e.test"

        await expect(comeInWithGoogle(email)).rejects.toMatchObject({ code: "SIGNUP_ACCESS_CLOSED" })

        await expect(account(email)).resolves.toEqual([])
        await expect(linkedTo(world.db.core, email)).resolves.toEqual([{ be_auth_user_by_google: null }])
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
        await expect(linkedTo(world.db.core, email)).resolves.toEqual([{ be_auth_user_by_google: null }])
        await expect(liveKeys(squatter.id)).resolves.toBe(1)
        await expect(login(email)).resolves.toMatchObject({ user: { email } })
    })
})
