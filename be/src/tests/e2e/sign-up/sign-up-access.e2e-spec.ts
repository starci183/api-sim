import { callDbFunction } from "@modules/platform/database"
import { INVITED } from "../../world/test-apps.options"
import { useTestWorld } from "../../world/use-test-world"

const PASSWORD = "a-password-for-this-run"
/** The sign-in doors take a state change from the screens' own origin only. */
const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

describe("sign-up kept to a list (AUTH_SIGNUP_ALLOWED)", () => {
    const world = useTestWorld({ apps: ["invited"] })

    const signUp = (email: string) =>
        world.apps.invited.api.post("/auth/signup", { email, password: PASSWORD }, FROM_SCREENS)

    it("signs a listed address in, and refuses another before it says whether it has an account", async () => {
        const listed = await signUp(INVITED)
        const stranger = await signUp("stranger@e2e.test")
        const sessions = await world.db.core.count("IdentitySessionEntity")
        const accounts = await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["stranger@e2e.test"])

        expect(listed.status).toBe(200)
        expect(listed.body).toMatchObject({ user: { email: INVITED } })
        expect(stranger.status).toBe(403)
        expect(stranger.body).toMatchObject({ code: "SIGNUP_ACCESS_CLOSED" })
        expect(stranger.headers["set-cookie"]).toBeUndefined()
        expect(sessions).toBe(1)
        expect(accounts).toEqual([])
    })

    it("leaves the Google door to the people of the list, and says so", async () => {
        const { api } = world.apps.invited

        const options = await api.get("/auth/options")
        const door = await api.get("/auth/google")

        expect(options.body).toEqual({ google: false, signup: "allowlist" })
        // This api holds no Google client, and that is what the door says: the list does not close it.
        expect(door.body).toMatchObject({ code: "PASSPORT_GOOGLE_UNAVAILABLE" })
    })
})
