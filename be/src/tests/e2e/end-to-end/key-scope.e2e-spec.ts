import { eachInOrder } from "@modules/platform/primitives"
import { callDbFunction } from "@modules/platform/database"
import openapi from "../../../../contracts/api/openapi.json"
import { useTestWorld } from "../../world/use-test-world"
import { simCaller } from "../../../../../ext/docs/end-to-end/api-sim-test"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** What the key door answers. */
interface MadeKey {
    readonly id: string
    readonly key: string
}

/** What the specs read of a shop. */
interface Shop {
    readonly id: string
    readonly madeByKey?: string
}

/** The body every refusal answers with. */
interface Refusal {
    readonly message: string
}

const METHODS = ["get", "post", "put", "patch", "delete"] as const

/** What the contract says of one operation, as far as this spec reads it. */
interface Operation {
    readonly security?: ReadonlyArray<object>
}

/** The doors of the contract by path and verb. */
type Paths = Readonly<Record<string, Readonly<Record<string, Operation>>>>

/** A read or a removal carries no body; a change carries an empty one. */
const BODIES = { get: undefined, delete: undefined, post: {}, put: {}, patch: {} }

/** The doors that tell of no shop, so a key is answered whatever it asks about. */
const TELLS_OF_NO_SHOP: ReadonlyArray<string> = ["get /_sim/actions"]

/** What an action answers. */
interface Ran {
    readonly deliveryIds: ReadonlyArray<string>
}

/** What the spec reads of the log. */
interface LogRead {
    readonly entries: ReadonlyArray<object>
}

/** The shop is asked about the way the door reads it: the list and the stream take "only", the rest "shop". */
const askedBy = (path: string): string => (path === "/_sim/shops" || path === "/_sim/stream" ? "only" : "shop")

/** One door of the control API as the router publishes it. */
interface Door {
    readonly method: (typeof METHODS)[number]
    readonly path: string
}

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

/** A person with a session, an access key of theirs, one shop they made and the calls of both. */
const person = async (world: ReturnType<typeof useTestWorld>, email: string) => {
    const { api, url } = world.apps.api
    const credentials = { email, password: "a-password-for-this-run" }
    const { body } = await api.post<SignedIn>("/auth/signup", credentials, FROM_SCREENS)
    const session = api.as(body.accessToken)
    const made = await session.post<MadeKey>("/mcp-keys", { name: "end-to-end" }, FROM_SCREENS)
    const own = await session.post<Shop>("/_sim/shops", { name: "A person's shop" })
    const call = simCaller({ url: url ?? "", key: made.body.key })
    return { session, call, key: api.as(made.body.key), keyId: made.body.id, theirs: own.body.id }
}

/** The caller of one test: a session or an access key. */
type Caller = Awaited<ReturnType<typeof person>>["key"]

/** Sets a shop up for SePay and sends one transfer at it; the id of its delivery. */
const act = async (caller: Caller, shop: string, text: string) => {
    await caller.put(`/_sim/app/sepay?shop=${shop}`, { webhookUrl: "http://127.0.0.1:9/hook" })
    const { body } = await caller.post<Ran>(`/_sim/sepay/transfers?shop=${shop}`, {
        amount: 1000,
        content: text,
    })
    return body.deliveryIds[0] ?? ""
}

/** The line of a door that answered another way than it should, or nothing. */
const offDoor = (door: string, answer: string): string => {
    const isRight = TELLS_OF_NO_SHOP.includes(door) ? answer === "answered" : answer.includes("answered 404")
    return isRight ? "" : `${door}: ${answer}`
}

describe("what an access key opens", () => {
    const world = useTestWorld({ apps: ["api"] })

    it("says not found for a shop the key did not make, at every door of the control API", async () => {
        const { call, key, theirs, session } = await person(world, "scope@e2e.test")
        const doors = doorsOf(openapi.paths).filter(
            ({ method, path }) => !(method === "post" && path === "/_sim/shops"),
        )
        const answers: Array<string> = []

        await eachInOrder(doors, async ({ method, path }) => {
            const named = path.replaceAll("{id}", theirs).replaceAll("{vendor}", "meta")
            const filled = named.replaceAll("{action}", "messages").replaceAll(/\{\w+\}/gu, "x")
            const target = `${filled}?${askedBy(path)}=${theirs}`
            const answer = await call(method.toUpperCase(), target, BODIES[method]).then(
                () => "answered",
                (error: unknown) => String(error),
            )
            answers.push(offDoor(`${method} ${path}`, answer))
        })
        const listed = await key.get<ReadonlyArray<Shop>>("/_sim/shops")
        const stillThere = await session.get(`/_sim/state/meta?shop=${theirs}`)

        expect(doors.length).toBeGreaterThan(25)
        expect(answers.filter((answer) => answer !== "")).toEqual([])
        expect(listed.body).toEqual([])
        expect(stillThere.status).toBe(200)
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["scope@e2e.test"])).toHaveLength(1)
    })

    it("lets a key read the log and send a delivery again, for its own shop alone", async () => {
        const { key, session, theirs } = await person(world, "log@e2e.test")
        const { body: own } = await key.post<Shop>("/_sim/shops", { name: "The key's shop" })
        const mine = await act(key, own.id, "Mine")
        const other = await act(session, theirs, "Theirs")

        const log = await key.get<LogRead>(`/_sim/log?shop=${own.id}`)
        const everything = await key.get("/_sim/log")
        const again = await key.post(`/_sim/deliveries/${mine}/replay`, {})
        const refused = await key.post(`/_sim/deliveries/${other}/replay`, {})
        await key.delete(`/_sim/shops/${own.id}`)

        expect([log.status, everything.status, again.status, refused.status]).toEqual([200, 404, 200, 404])
        expect(JSON.stringify(log.body.entries)).toContain("Mine")
        expect(JSON.stringify(log.body.entries)).not.toContain("Theirs")
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["log@e2e.test"])).toHaveLength(1)
    })

    it("opens the shops the key made, up to its limit, and leaves them to the person once it is revoked", async () => {
        const { key, keyId, session } = await person(world, "limit@e2e.test")
        const open = (name: string) => key.post<Shop & Refusal>("/_sim/shops", { name })

        const first = await open("One")
        await open("Two")
        await open("Three")
        const full = await open("Four")
        const read = await key.get(`/_sim/state/meta?shop=${first.body.id}`)
        const listed = await key.get<ReadonlyArray<Shop>>("/_sim/shops")
        await session.delete(`/mcp-keys/${keyId}`, FROM_SCREENS)
        const after = await key.get(`/_sim/state/meta?shop=${first.body.id}`)
        const kept = await session.get<ReadonlyArray<Shop>>("/_sim/shops")

        expect(first.body.madeByKey).toBe(keyId)
        expect(full.status).toBeGreaterThanOrEqual(400)
        expect(full.body.message).toContain("already has 3 shops")
        expect(read.status).toBe(200)
        expect(listed.body.map((shop) => shop.madeByKey)).toEqual([keyId, keyId, keyId])
        expect(after.status).toBe(401)
        expect(kept.body.filter((shop) => shop.madeByKey === keyId)).toHaveLength(3)
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["limit@e2e.test"])).toHaveLength(1)
        await eachInOrder(listed.body, async ({ id }) => {
            await session.delete(`/_sim/shops/${id}`)
        })
    })
})
