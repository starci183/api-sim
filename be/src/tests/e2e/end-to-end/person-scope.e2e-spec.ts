import { eachInOrder } from "@modules/platform/primitives"
import { callDbFunction } from "@modules/platform/database"
import openapi from "../../../../contracts/api/openapi.json"
import { useTestWorld } from "../../world/use-test-world"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** What the specs read of a shop. */
interface Shop {
    readonly id: string
    readonly name: string
}

/** What the door of the viewer answers. */
interface Viewer {
    readonly isOperator: boolean
    readonly isShared: boolean
}

/** What an action answers. */
interface Ran {
    readonly deliveryIds: ReadonlyArray<string>
}

/** What a story or a played person answers. */
interface Made {
    readonly id: string
}

const METHODS = ["get", "post", "put", "patch", "delete"] as const

/** What the contract says of one operation, as far as this spec reads it. */
interface Operation {
    readonly security?: ReadonlyArray<object>
}

/** The doors of the contract by path and verb. */
type Paths = Readonly<Record<string, Readonly<Record<string, Operation>>>>

/** One door of the control API as the router publishes it. */
interface Door {
    readonly method: (typeof METHODS)[number]
    readonly path: string
}

/** The doors that answer a person whatever shop is named, for they tell of no shop or of the caller's own alone. */
const TELLS_OF_NO_SHOP: ReadonlyArray<string> = [
    "get /_sim/me",
    "get /_sim/actions",
    "get /_sim/origins",
    "get /_sim/clock",
    "get /_sim/profiles",
    "get /_sim/scenarios",
    "post /_sim/profiles",
    "post /_sim/shops",
]

/** The doors that are the operators' alone. */
const OPERATORS_ONLY: ReadonlyArray<string> = [
    "post /_sim/clock",
    "get /_sim/world",
    "post /_sim/world",
    "post /_sim/world/sample",
]

/** Every door of the control API that asks who calls, from the contract made of the app's own routes. */
const doorsOf = (paths: Paths): ReadonlyArray<Door> =>
    Object.entries(paths)
        .filter(([path]) => path.startsWith("/_sim/"))
        .flatMap(([path, operations]) =>
            Object.entries(operations).flatMap(([name, operation]) => {
                const method = METHODS.find((each) => each === name)
                const isPublic = operation.security?.length === 0
                return method === undefined || isPublic ? [] : [{ method, path }]
            }),
        )

/** The status a stranger gets at a door when they ask about a shop that is not theirs. */
const statusFor = (door: string): number => {
    if (TELLS_OF_NO_SHOP.includes(door)) return 200
    return OPERATORS_ONLY.includes(door) ? 403 : 404
}

/** A signed-in person and the shop they start with. */
const person = async (world: ReturnType<typeof useTestWorld>, email: string) => {
    const { api, url } = world.apps.personal
    const credentials = { email, password: "a-password-for-this-run" }
    const { body } = await api.post<SignedIn>("/auth/signup", credentials, FROM_SCREENS)
    const session = api.as(body.accessToken)
    const { body: shops } = await session.get<ReadonlyArray<Shop>>("/_sim/shops")
    /** The status of any verb: the caller of the world has no PATCH. */
    const ask = async (method: Door["method"], path: string, given: object): Promise<number> => {
        const hasBody = method !== "get" && method !== "delete"
        const answer = await fetch(`${url ?? ""}${path}`, {
            method: method.toUpperCase(),
            headers: { authorization: `Bearer ${body.accessToken}`, "content-type": "application/json" },
            ...(hasBody ? { body: JSON.stringify(given) } : {}),
        })
        await answer.body?.cancel()
        return answer.status
    }
    return { session, ask, shops, shop: shops[0]?.id ?? "" }
}

describe("what a person opens where each has shops of their own", () => {
    const world = useTestWorld({ apps: ["personal"] })

    it("starts each person with one shop of their own, filled with sample data at every vendor", async () => {
        const an = await person(world, "an@e2e.test")
        const binh = await person(world, "binh@e2e.test")

        const again = await an.session.get<ReadonlyArray<Shop>>("/_sim/shops")
        const meta = await an.session.get(`/_sim/state/meta?shop=${an.shop}`)
        const viewer = await an.session.get<Viewer>("/_sim/me")

        expect([an.shops.length, binh.shops.length]).toEqual([1, 1])
        expect(an.shop).not.toBe(binh.shop)
        expect(again.body.map(({ id }) => id)).toEqual([an.shop])
        expect(JSON.stringify(meta.body)).toContain("p-an")
        expect(viewer.body).toMatchObject({ isOperator: false, isShared: false })
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["an@e2e.test"])).toHaveLength(1)
    })

    it("tells a stranger nothing of a shop, at every door of the control API", async () => {
        const an = await person(world, "owner@e2e.test")
        const binh = await person(world, "stranger@e2e.test")
        const { body: added } = await an.session.post<Made>("/_sim/profiles", { name: "Only mine" })
        await an.ask("patch", `/_sim/profiles/${added.id}`, { color: "teal" })
        const doors = doorsOf(openapi.paths)
        const wrong: Array<string> = []

        await eachInOrder(doors, async ({ method, path }) => {
            const door = `${method} ${path}`
            const id = path.startsWith("/_sim/profiles") ? added.id : an.shop
            const named = path.replaceAll("{id}", id).replaceAll("{vendor}", "meta")
            const filled = named.replaceAll("{action}", "messages").replaceAll(/\{\w+\}/gu, "x")
            const asked = path === "/_sim/shops" || path === "/_sim/stream" ? "only" : "shop"
            const isUnnamed = TELLS_OF_NO_SHOP.includes(door)
            const target = isUnnamed ? filled : `${filled}?${asked}=${an.shop}`
            const given = isUnnamed || path.startsWith("/_sim/profiles") ? { name: "x" } : { shop: an.shop }
            const status = await binh.ask(method, target, given)
            if (status !== statusFor(door)) wrong.push(`${door}: ${status}`)
        })
        const stillThere = await an.session.get<ReadonlyArray<Shop>>(`/_sim/shops?only=${an.shop}`)
        const people = await binh.session.get("/_sim/profiles")

        expect(doors.length).toBeGreaterThan(25)
        expect(wrong).toEqual([])
        expect(stillThere.body).toMatchObject([{ id: an.shop, name: an.shops[0]?.name }])
        expect(JSON.stringify(people.body)).not.toContain("Only mine")
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["owner@e2e.test"])).toHaveLength(1)
    })

    it("lets a person work at their own shop, while what concerns everybody is refused", async () => {
        const { session, shop } = await person(world, "worker@e2e.test")
        await session.put(`/_sim/app/sepay?shop=${shop}`, { webhookUrl: "http://127.0.0.1:9/hook" })

        const ran = await session.post<Ran>(`/_sim/sepay/transfers?shop=${shop}`, { amount: 1000, content: "Mine" })
        const replayed = await session.post(`/_sim/deliveries/${ran.body.deliveryIds[0] ?? ""}/replay`, {})
        const log = await session.get(`/_sim/log?shop=${shop}`)
        const played = await session.post<Made>("/_sim/scenarios/sepay-short/runs", { shop })
        const stopped = await session.delete(`/_sim/scenarios/runs/${played.body.id}`)
        const reset = await session.post("/_sim/reset", { shop })
        const unnamed = await session.get("/_sim/state/meta")
        const everything = await session.post("/_sim/reset", {})
        const clock = await session.post("/_sim/clock", { forwardMs: 1000 })

        expect([ran.status, replayed.status, log.status, reset.status]).toEqual([200, 200, 200, 200])
        expect([played.status, stopped.status]).toEqual([200, 200])
        expect(JSON.stringify(log.body)).toContain("Mine")
        expect([unnamed.status, everything.status, clock.status]).toEqual([400, 400, 403])
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["worker@e2e.test"])).toHaveLength(1)
    })
})
