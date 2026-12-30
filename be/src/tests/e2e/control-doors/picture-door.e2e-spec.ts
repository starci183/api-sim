import { pngUrl } from "../../fixtures/builders/world.builder"
import { useTestWorld } from "../../world/use-test-world"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** What a new shop shows at one vendor. */
interface ShownAccount {
    readonly logo: string
}

/** The accounts of a new shop. */
interface ShownAccounts {
    readonly zalo: ShownAccount
}

/** A new shop. */
interface MadeShop {
    readonly places: ShownAccounts
}

describe("the door of the pictures", () => {
    const world = useTestWorld({ apps: ["api"] })

    const signedIn = async () => {
        const { api } = world.apps.api
        const { body } = await api.post<SignedIn>(
            "/auth/signup",
            { email: "pictures@e2e.test", password: "a-password-for-this-run" },
            FROM_SCREENS,
        )
        return { api: api.as(body.accessToken), token: body.accessToken }
    }

    it("shows a kept picture to anybody who has its address, as a picture and nothing else", async () => {
        const { api, token } = await signedIn()
        const made = await api.post<MadeShop>("/_sim/shops", { name: "Second", places: { zalo: { logo: pngUrl() } } })
        const { logo } = made.body.places.zalo

        const open = await world.apps.api.api.get(`/_sim/pictures/${logo}`)
        const sessions = await world.db.core.count("IdentitySessionEntity")

        expect(open.status).toBe(200)
        // the open door signs nobody in
        expect(sessions).toBe(1)
        expect(open.headers).toMatchObject({
            "content-type": "image/png",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; sandbox",
        })
        expect(logo).toMatch(/^[0-9a-f]{32}$/)
        expect(JSON.stringify(made.body)).not.toContain(token)
    })

    it("answers one and the same to every address that names no picture, and lists none", async () => {
        const { api } = world.apps.api
        const asked = ["0".repeat(32), "tiem-mau", "1", "..%2Fstate.v2.json"]

        const answers = await Promise.all(asked.map((id) => api.get(`/_sim/pictures/${id}`)))
        const list = await api.get("/_sim/pictures")

        expect(answers.map(({ status }) => status)).toEqual([404, 404, 404, 404])
        expect(new Set(answers.map(({ body }) => JSON.stringify(body))).size).toBe(1)
        expect(list.status).toBe(404)
    })

    it("still asks for an account to change, remove, load or download", async () => {
        const { api } = world.apps.api
        const id = "0".repeat(32)

        const answers = await Promise.all([
            api.post("/_sim/shops", { name: "Second", places: { zalo: { logo: pngUrl() } } }, FROM_SCREENS),
            api.post("/_sim/reset", {}, FROM_SCREENS),
            api.delete("/_sim/shops/tiem-mau", FROM_SCREENS),
            api.post("/_sim/world", {}, FROM_SCREENS),
            api.get("/_sim/world"),
            api.get("/_sim/shops"),
        ])
        const written = await Promise.all([
            api.post(`/_sim/pictures/${id}`, {}, FROM_SCREENS),
            api.delete(`/_sim/pictures/${id}`, FROM_SCREENS),
        ])

        expect(answers.map(({ status }) => status)).toEqual([401, 401, 401, 401, 401, 401])
        expect(written.map(({ status }) => status)).not.toContain(200)
    })
})
