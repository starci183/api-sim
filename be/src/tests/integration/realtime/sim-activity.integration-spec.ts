import { randomBytes } from "node:crypto"
import { eachInOrder } from "@modules/platform/primitives"
import { openEventStream, type OpenStream, type StreamCall } from "../../world/event-stream.client"
import { useTestWorld } from "../../world/use-test-world"

/** The sign-up doors take a state change from the screens' own origin only. */
const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }
/** Made for each run, so no password stands in the code. */
const PASSWORD = randomBytes(16).toString("hex")
const TRANSFER = { amount: 150_000, content: "DH1003 thanh toan" }
/** The frame a transfer tells its shop by; the id is the vendor's own. */
const TRANSFERRED = '"what":"transfers"'

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** A shop as its door answers it. */
interface ShopAnswer {
    readonly id: string
}

const world = useTestWorld({ modules: [], apps: ["api", "replica"] })
const opened: Array<OpenStream> = []

const account = async (name: string): Promise<string> => {
    const { body } = await world.apps.api.api.post<SignedIn>(
        "/auth/signup",
        { email: `${name}@e2e.test`, password: PASSWORD },
        FROM_SCREENS,
    )
    return body.accessToken
}

/** The two copies of the api on the one Redis and database. */
type Copy = "api" | "replica"

/** A new session of an account that is there already, at one copy of the api. */
const signIn = async (name: string, at: Copy = "api"): Promise<string> => {
    const { body } = await world.apps[at].api.post<SignedIn>(
        "/auth/login",
        { email: `${name}@e2e.test`, password: PASSWORD },
        FROM_SCREENS,
    )
    return body.accessToken
}

const follow = async (call: StreamCall, at: Copy = "api"): Promise<OpenStream> => {
    const stream = await openEventStream(`${world.apps[at].url ?? ""}/_sim/stream`, call)
    opened.push(stream)
    return stream
}

const until = (label: string, check: () => boolean): Promise<true> =>
    world.waitFor(label, () => Promise.resolve(check() || null), { intervalMs: 10 })

/** Opens the stream and waits for the heartbeat that says it stands. */
const open = async (call: StreamCall, at: Copy = "api"): Promise<OpenStream> => {
    const stream = await follow(call, at)
    await until("the first heartbeat", () => stream.heartbeats().length > 0)
    return stream
}

const transfer = async (token: string, shop?: string, copy: Copy = "api"): Promise<number> => {
    const at = shop === undefined ? "" : `?shop=${shop}`
    const { status } = await world.apps[copy].api.as(token).post(`/_sim/sepay/transfers${at}`, TRANSFER)
    return status
}

/** What the frames of a stream say, without the ids, which each stream counts for itself. */
const told = (stream: OpenStream): ReadonlyArray<string> => stream.frames().map(({ data }) => data)

/** The shop a frame names; empty for what concerns every shop. */
const shopOf = (data: string): string => /"shop":"([^"]*)"/.exec(data)?.[1] ?? "none"

/** The numbers at the end of the ids, by which a client resumes. */
const placesOf = (stream: OpenStream): ReadonlyArray<number> =>
    stream.frames().map(({ id }) => Number(id.split(".").at(-1)))

const transfersOf = (stream: OpenStream): number =>
    stream.frames().filter(({ data }) => data.includes(TRANSFERRED)).length

const seen = (stream: OpenStream, count: number): Promise<true> =>
    until(`${count} transfers on the stream`, () => transfersOf(stream) >= count)

describe("the activity stream of the simulator", () => {
    afterEach(() => {
        for (const stream of opened.splice(0)) stream.close()
    })

    it("realtime/subscriber-receives-push: two accounts both get a transfer the moment it is made", async () => {
        const anna = await account("anna")
        const one = await open({ token: anna })
        const two = await open({ token: await account("bao") })

        await transfer(anna)
        await Promise.all([seen(one, 1), seen(two, 1)])

        expect(transfersOf(one)).toBe(1)
        expect(told(two)).toEqual(told(one))
        expect(one.frames().filter(({ data }) => data.includes(TRANSFER.content))).toEqual([])
    })

    it("realtime/foreign-topic-is-isolated: nobody follows without an account, or resumes in the stream of another", async () => {
        const cuong = await account("cuong")
        const own = await open({ token: cuong })
        const start = own.heartbeats()[0]?.id ?? ""
        await transfer(cuong)
        await seen(own, 1)

        const stranger = await follow({ after: start })
        const other = await open({ token: await account("dung"), after: start })
        const back = await open({ token: cuong, after: start })
        await seen(back, 1)

        expect(stranger.status).toBe(401)
        expect(other.frames()).toEqual([])
        expect(back.frames()).toEqual(own.frames())
    })

    it("realtime/disconnect-releases-subscription: sixty clients that went away do not push out the one that stays", async () => {
        const token = await account("giang")
        const stays = await open({ token })
        await eachInOrder(Array.from({ length: 60 }), async () => {
            const gone = await open({ token })
            gone.close()
        })

        await transfer(token)
        await seen(stays, 1)

        // One account may hold fifty streams; were the sixty still counted, this oldest one would have been ended.
        expect(stays.isOver()).toBe(false)
        expect(transfersOf(stays)).toBe(1)
    })

    it("realtime/resume-after-reconnect: brings what was missed once, and goes on after a restart of the api", async () => {
        const token = await account("hoa")
        const first = await open({ token })
        await transfer(token)
        await seen(first, 1)
        first.close()
        await transfer(token)

        const back = await open({ token, after: first.frames().at(-1)?.id ?? "" })
        await seen(back, 1)
        const ids = [...first.frames(), ...back.frames()].map(({ id }) => id)
        await world.apps.api.restart()
        await until("the end of the old stream", () => back.isOver())
        // Each start of the test world signs with a key of its own, so the person signs in again.
        const renewed = await signIn("hoa")
        const afterRestart = await open({ token: renewed, after: ids.at(-1) ?? "" })
        await transfer(renewed)
        await seen(afterRestart, 1)

        expect(new Set(ids).size).toBe(ids.length)
        expect(transfersOf(back)).toBe(1)
        expect(transfersOf(afterRestart)).toBe(1)
    })
})

describe("the activity stream across two copies of the api", () => {
    afterEach(() => {
        for (const stream of opened.splice(0)) stream.close()
    })

    it("realtime/push-crosses-replicas: a transfer made at one copy reaches a reader held by the other, both ways", async () => {
        const here = await account("lan")
        const there = await signIn("lan", "replica")
        const atHere = await open({ token: here })
        const atThere = await open({ token: there }, "replica")

        await transfer(here)
        await Promise.all([seen(atHere, 1), seen(atThere, 1)])
        await transfer(there, undefined, "replica")
        await Promise.all([seen(atHere, 2), seen(atThere, 2)])

        expect(told(atThere)).toEqual(told(atHere))
        expect(placesOf(atThere)).toEqual(atThere.frames().map((_, index) => index + 1))
    })

    it("realtime/resume-after-reconnect: a reader that lands on the other copy gets what it missed, once", async () => {
        const here = await account("minh")
        const first = await open({ token: here })
        await transfer(here)
        await seen(first, 1)
        first.close()
        await transfer(here)

        const there = await signIn("minh", "replica")
        const back = await open({ token: there, after: first.frames().at(-1)?.id ?? "" }, "replica")
        await seen(back, 1)
        await transfer(here)
        await seen(back, 2)

        expect(transfersOf(back)).toBe(2)
        expect(placesOf(back)).toEqual(
            back.frames().map((_, index) => Number(first.frames().at(-1)?.id.split(".").at(-1)) + index + 1),
        )
    })

    it("goes on while Redis is away, and the open stream catches up when it is back", async () => {
        const token = await account("nga")
        const stream = await open({ token: await signIn("nga", "replica") }, "replica")
        let status = 0

        await world.infra.redis.during(async () => {
            status = await transfer(token)
        })
        await seen(stream, 1)

        expect(status).toBe(200)
        expect(stream.isOver()).toBe(false)
        expect(transfersOf(stream)).toBe(1)
    })
})

describe("the activity stream of one shop", () => {
    afterEach(() => {
        for (const stream of opened.splice(0)) stream.close()
    })

    it("realtime/foreign-topic-is-isolated: a stream of one shop shows nothing of another, live or resumed", async () => {
        const token = await account("khanh")
        const [home] = (await world.apps.api.api.as(token).get<ReadonlyArray<ShopAnswer>>("/_sim/shops")).body
        const only = home?.id ?? ""
        const whole = await open({ token })
        const scoped = await open({ token, only })
        const other = (await world.apps.api.api.as(token).post<ShopAnswer>("/_sim/shops", { name: "Second shop" })).body
            .id

        await transfer(token, only)
        await transfer(token, other)
        await transfer(token, only)
        await Promise.all([seen(whole, 3), seen(scoped, 2)])
        const start = scoped.heartbeats()[0]?.id ?? ""
        const back = await open({ token, only, after: start })
        const crossed = await open({ token, only, after: whole.heartbeats()[0]?.id ?? "" })
        const absent = await open({ token, only: "gone", after: start })
        await Promise.all([seen(back, 2), seen(crossed, 2)])

        expect(told(whole).join()).toContain(`"shop":"${other}"`)
        expect(
            told(scoped)
                .map((data) => shopOf(data))
                .filter((shop) => shop !== only),
        ).toEqual([])
        expect(told(scoped)).toEqual(told(whole).filter((data) => data.includes(`"shop":"${only}"`)))
        // Numbered one after the other, so no gap says that something was left out.
        expect(placesOf(scoped)).toEqual(scoped.frames().map((_, index) => index + 1))
        expect([back.frames(), crossed.frames()]).toEqual([scoped.frames(), scoped.frames()])
        expect(told(absent)).toEqual([])
    })
})
