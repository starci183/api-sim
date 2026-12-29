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

const world = useTestWorld({ modules: [], apps: ["api"] })
const opened: Array<OpenStream> = []

const account = async (name: string): Promise<string> => {
    const { body } = await world.apps.api.api.post<SignedIn>(
        "/auth/signup",
        { email: `${name}@e2e.test`, password: PASSWORD },
        FROM_SCREENS,
    )
    return body.accessToken
}

/** A new session of an account that is there already. */
const signIn = async (name: string): Promise<string> => {
    const { body } = await world.apps.api.api.post<SignedIn>(
        "/auth/login",
        { email: `${name}@e2e.test`, password: PASSWORD },
        FROM_SCREENS,
    )
    return body.accessToken
}

const follow = async (call: StreamCall): Promise<OpenStream> => {
    const stream = await openEventStream(`${world.apps.api.url ?? ""}/_sim/stream`, call)
    opened.push(stream)
    return stream
}

const until = (label: string, check: () => boolean): Promise<true> =>
    world.waitFor(label, () => Promise.resolve(check() || null), { intervalMs: 10 })

/** Opens the stream and waits for the heartbeat that says it stands. */
const open = async (call: StreamCall): Promise<OpenStream> => {
    const stream = await follow(call)
    await until("the first heartbeat", () => stream.heartbeats().length > 0)
    return stream
}

const transfer = async (token: string): Promise<void> => {
    await world.apps.api.api.as(token).post("/_sim/sepay/transfers", TRANSFER)
}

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
        expect(two.frames()).toEqual(one.frames())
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
