import manifest from "../../../../../package.json"
import { useTestWorld } from "../../world/use-test-world"

const EMAIL = "owner@e2e.test"
const PASSWORD = "a-password-for-this-run"
/** The sign-up doors take a state change from the screens' own origin only. */
const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }
/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

describe("the control doors of the simulator", () => {
    const world = useTestWorld({ apps: ["api"] })

    const accessToken = async (): Promise<string> => {
        const signedUp = await world.apps.api.api.post<SignedIn>(
            "/auth/signup",
            { email: EMAIL, password: PASSWORD },
            FROM_SCREENS,
        )
        return signedUp.body.accessToken
    }

    it("answers 401 without a token, 200 to a signed-in account, and health, with the version of the release, to anyone", async () => {
        const { api } = world.apps.api

        const anonymous = await api.get("/_sim/vendors")
        const signedIn = await api.as(await accessToken()).get("/_sim/vendors")
        const health = await api.get("/_sim/health")

        const sessions = await world.db.core.count("IdentitySessionEntity")

        expect(sessions).toBe(1)
        expect(anonymous.status).toBe(401)
        expect(signedIn.status).toBe(200)
        expect(health.status).toBe(200)
        expect(health.body).toMatchObject({ version: manifest.version })
    })

    it.each([
        ["/_sim/sepay/transfers", 2 * 1024 * 1024],
        ["/auth/login", 200 * 1024],
    ])("answers 413 in the app's error shape to a body over the limit of %s", async (path, size) => {
        const answer = await world.apps.api.api.post(path, { note: "x".repeat(size) })

        expect(answer.status).toBe(413)
        expect(answer.body).toMatchObject({ code: "ERRORS_BODY_TOO_LARGE", kind: "invalid" })
    })
})
