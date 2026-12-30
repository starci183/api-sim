import { fakeIds, mock } from "@starci/jest-preset"
import { IdentitySignInService, IdentitySignUpService } from "@modules/domain/identity"
import type { HttpExchange } from "@modules/integrations/passport"
import { CLOCK, type Clock } from "@modules/platform/clock"
import { useTestWorld } from "../../world/use-test-world"

const PASSWORD = fakeIds().next()
const EMAIL = "keys@e2e.test"

/** Past the 30 seconds within which a spent token still counts as a sibling tab's. */
const PAST_GRACE_MS = 31_000

/** A request of one browser with the refresh cookie it holds, and the response that records what is written to it. */
const tab = (token?: string): HttpExchange => ({
    req: Object.assign(mock<HttpExchange["req"]>(), {
        body: { email: EMAIL, password: PASSWORD },
        headers: token === undefined ? {} : { cookie: `refresh_token=${token}` },
        ip: "127.0.0.1",
    }),
    res: mock<HttpExchange["res"]>(),
})

/** The refresh tokens a response put into the cookie. */
const written = (exchange: HttpExchange): ReadonlyArray<string> =>
    jest.mocked(exchange.res.cookie).mock.calls.map(([, value]) => value)

/** One browser whose tabs all send the same cookie at once, against the rows and row locks of a real Postgres. */
describe("tabs that refresh one cookie at the same moment", () => {
    const world = useTestWorld({ modules: [] })

    const signIn = () => world.resolve(IdentitySignInService)
    const refresh = (exchange: HttpExchange) => signIn().refresh(exchange)
    const sessions = () => world.db.core.count("IdentitySessionEntity")

    beforeAll(async () => {
        await world
            .resolve(IdentitySignUpService)
            .signup(tab(), { email: EMAIL, password: PASSWORD, name: "Many Tabs" })
    })

    /** A browser that has just signed in: the token in its cookie. */
    const signedIn = async (): Promise<string | undefined> => {
        const first = tab()
        await signIn().login(first)
        return written(first)[0]
    }

    it.each([5, 10])("answers %i of them, keeps the session and writes at most four successors", async (count) => {
        const spent = await signedIn()
        const open = await sessions()
        const tabs = Array.from({ length: count }, () => tab(spent))

        const grants = await Promise.all(tabs.map((each) => refresh(each)))

        expect(grants.filter((grant) => grant.accessToken !== "")).toHaveLength(count)
        const successors = tabs.flatMap((each) => written(each))
        expect(successors).toHaveLength(4)
        const silent = tabs.filter((each) => written(each).length === 0)
        expect(silent.flatMap((each) => jest.mocked(each.res.clearCookie).mock.calls)).toEqual([])
        await expect(sessions()).resolves.toBe(open)
        await expect(refresh(tab(successors.at(-1)))).resolves.toHaveProperty("accessToken")
        await expect(sessions()).resolves.toBe(open)
    })

    it("still ends the session when a spent token comes back after the window", async () => {
        const spent = await signedIn()
        const open = await sessions()
        const rotated = tab(spent)
        await refresh(rotated)
        const clock = world.resolve<Clock>(CLOCK)
        jest.spyOn(clock, "now").mockReturnValue(new Date(clock.now().getTime() + PAST_GRACE_MS))

        await expect(refresh(tab(spent))).rejects.toMatchObject({ code: "IDENTITY_REFRESH_REUSED" })
        await expect(sessions()).resolves.toBe(open - 1)
        await expect(refresh(tab(written(rotated)[0]))).rejects.toBeDefined()
    })
})
