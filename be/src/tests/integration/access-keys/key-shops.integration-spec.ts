import { randomBytes } from "node:crypto"
import { useTestWorld } from "../../world/use-test-world"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }
/** Made for each run, so no password stands in the code. */
const PASSWORD = randomBytes(16).toString("hex")

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** What the key door answers. */
interface MadeKey {
    readonly id: string
    readonly key: string
}

/** What the spec reads of a shop. */
interface Shop {
    readonly id: string
    readonly madeByKey?: string
}

describe("the shops of two access keys of one person", () => {
    const world = useTestWorld({ modules: [], apps: ["api"] })

    it("are each the key's own: the other key does not find them, the person sees both", async () => {
        const { api } = world.apps.api
        const { body } = await api.post<SignedIn>(
            "/auth/signup",
            { email: "two-keys@e2e.test", password: PASSWORD },
            FROM_SCREENS,
        )
        const session = api.as(body.accessToken)
        const newKey = async (name: string) => {
            const { body: made } = await session.post<MadeKey>("/mcp-keys", { name }, FROM_SCREENS)
            return { id: made.id, call: api.as(made.key) }
        }
        const first = await newKey("first suite")
        const second = await newKey("second suite")
        const mine = await first.call.post<Shop>("/_sim/shops", { name: "The first key's shop" })

        const read = await first.call.get(`/_sim/state/meta?shop=${mine.body.id}`)
        const refused = await second.call.get(`/_sim/state/meta?shop=${mine.body.id}`)
        const listed = await second.call.get<ReadonlyArray<Shop>>("/_sim/shops")
        const all = await session.get<ReadonlyArray<Shop>>("/_sim/shops")
        await session.delete(`/_sim/shops/${mine.body.id}`)

        expect(read.status).toBe(200)
        expect(refused.status).toBe(404)
        expect(listed.body).toEqual([])
        expect(all.body.map((shop) => shop.madeByKey)).toContain(first.id)
        expect(await world.db.core.count("AccessKeyEntity", { where: { id: second.id } })).toBe(1)
    })
})
