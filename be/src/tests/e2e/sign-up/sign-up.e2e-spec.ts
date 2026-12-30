import { callDbFunction } from "@modules/platform/database"
import { useTestWorld } from "../../world/use-test-world"

const PASSWORD = "a-password-for-this-run"
/** The sign-in doors take a state change from the screens' own origin only. */
const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }
/** The cookie that holds the session; the doors also send an empty one that clears the cookie of an older path. */
const SESSION_COOKIE = /refresh_token=[^;,]+/
const COOKIE_EXPIRY = /Expires=[^;]+/g

/** The signed-in person an answer names. */
interface GrantedUser {
    readonly id: string
    readonly email: string
}

/** What the login door and the sign-up door answer. */
interface Grant {
    readonly accessToken: string
    readonly expiresIn: number
    readonly expiresAt: string
    readonly user: GrantedUser
}

/** The cookies of an answer without what differs between two sessions: their names, order and attributes. */
const shapeOf = (cookies: string | undefined): string | undefined =>
    cookies?.replace(SESSION_COOKIE, "refresh_token=...").replace(COOKIE_EXPIRY, "Expires=...")

describe("sign-up without a mail", () => {
    const world = useTestWorld({ apps: ["api"] })

    /** The stored facts of an address, by the door of the database that answers them. */
    const stored = (email: string) => callDbFunction(world.db.core, "public.be_auth_user_by_email", [email])
    const signUp = (email: string, password = PASSWORD) =>
        world.apps.api.api.post<Grant>("/auth/signup", { email, password }, FROM_SCREENS)
    const login = (email: string) =>
        world.apps.api.api.post<Grant>("/auth/login", { email, password: PASSWORD }, FROM_SCREENS)

    it("signs the person in with the answer and the cookie of the login door", async () => {
        const { api } = world.apps.api

        const signedUp = await signUp("New.Person@e2e.test")
        const cookies = signedUp.headers["set-cookie"]
        const session = await api.get<Grant>("/auth/session", {
            headers: { ...FROM_SCREENS.headers, cookie: SESSION_COOKIE.exec(cookies ?? "")?.[0] ?? "" },
        })
        const door = await api.as(signedUp.body.accessToken).get("/_sim/vendors")
        const signedIn = await login("new.person@e2e.test")

        expect(signedUp.status).toBe(200)
        expect(signedUp.body.user.email).toBe("new.person@e2e.test")
        expect(session.status).toBe(200)
        expect(session.body.user.id).toBe(signedUp.body.user.id)
        expect(door.status).toBe(200)
        expect(signedIn.status).toBe(signedUp.status)
        expect(Object.keys(signedIn.body).sort()).toEqual(Object.keys(signedUp.body).sort())
        expect(signedIn.body.user).toEqual(signedUp.body.user)
        expect(shapeOf(cookies)).toContain("refresh_token=...; Max-Age=")
        expect(shapeOf(signedIn.headers["set-cookie"])).toBe(shapeOf(cookies))
    })

    it("stores that nobody proved the address, and a login does not change that", async () => {
        await signUp("unproven@e2e.test")
        const signedIn = await login("unproven@e2e.test")

        expect(signedIn.status).toBe(200)
        await expect(stored("unproven@e2e.test")).resolves.toMatchObject([{ email_confirmed_at: null }])
    })

    it("refuses an address that has an account, by name, and holds the limit on that answer too", async () => {
        await signUp("taken@e2e.test")

        const taken = await signUp("Taken@e2e.test", "another-password")
        const stillTheirs = await login("taken@e2e.test")
        const more = await Promise.all(["b", "c", "d", "e"].map((name) => signUp("taken@e2e.test", `password-${name}`)))

        expect(taken.status).toBe(409)
        expect(taken.body).toMatchObject({ code: "IDENTITY_EMAIL_TAKEN" })
        expect(taken.headers["set-cookie"]).toBeUndefined()
        expect(stillTheirs.status).toBe(200)
        expect(more.map((answer) => answer.status).sort()).toEqual([409, 409, 409, 429])
        expect(more.find((answer) => answer.status === 429)?.body).toMatchObject({
            code: "IDENTITY_TOO_MANY_ATTEMPTS",
        })
    })

    it("admits one of two sign-ups of an address made at the same time", async () => {
        const answers = await Promise.all([signUp("twice@e2e.test"), signUp("twice@e2e.test", "another-password")])

        expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    })

    it("refuses a password that is too short, and stores no account", async () => {
        const refused = await signUp("short@e2e.test", "short")

        expect(refused.status).toBe(400)
        expect(refused.body).toMatchObject({ code: "IDENTITY_PASSWORD_INVALID" })
        await expect(stored("short@e2e.test")).resolves.toEqual([])
    })

    it.each(["confirm", "resend", "forgot", "reset"])("has no door named %s", async (door) => {
        const answer = await world.apps.api.api.post(`/auth/${door}`, { email: "a@e2e.test" }, FROM_SCREENS)

        expect(answer.status).toBe(404)
    })
})
