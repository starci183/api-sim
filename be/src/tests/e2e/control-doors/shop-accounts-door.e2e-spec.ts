import { useTestWorld } from "../../world/use-test-world"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

describe("the door of a shop's accounts at vendors", () => {
    const world = useTestWorld({ apps: ["api"] })

    it("hands the accounts to the engine by vendor id, refuses a wrong shape, and adds no shop for either", async () => {
        const { api: open } = world.apps.api
        const person = { email: "accounts@e2e.test", password: "a-password-for-this-run" }
        const { body } = await open.post<SignedIn>("/auth/signup", person, FROM_SCREENS)
        const api = open.as(body.accessToken)
        const make = (places: object) => api.post("/_sim/shops", { name: "Second", places })

        const unknown = await make({ nobody: { name: "Hotel", fields: { propertyId: "222222" } } })
        const shapeless = await make({ nobody: { name: 3 } })
        const foreign = await make({ nobody: { handle: "x" } })
        const list = await api.get("/_sim/shops")
        const sessions = await world.db.core.count("IdentitySessionEntity")

        expect(unknown.status).toBe(400)
        expect(unknown.body).toMatchObject({
            code: "SIMULATION_INPUT_INVALID",
            message: "places.nobody: no vendor keeps an account under this name.",
        })
        expect([shapeless.status, foreign.status]).toEqual([400, 400])
        expect(shapeless.body).not.toMatchObject({ code: "SIMULATION_INPUT_INVALID" })
        expect(list.body).toHaveLength(1)
        expect(sessions).toBe(1)
    })
})
