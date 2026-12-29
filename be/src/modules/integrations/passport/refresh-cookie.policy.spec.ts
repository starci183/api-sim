import { Test } from "@nestjs/testing"
import { defaultRefreshCookieName } from "./refresh-cookie.policy"

const NAMER: unique symbol = Symbol("refresh-cookie.namer")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: NAMER, useValue: defaultRefreshCookieName }],
    }).compile()
    return moduleRef.get<typeof defaultRefreshCookieName>(NAMER)
}

describe("defaultRefreshCookieName", () => {
    it("differs between two stacks of one host, which a browser gives one cookie jar whatever the port", async () => {
        const nameOf = await build()

        const names = ["http://127.0.0.1:4900", "http://127.0.0.1:6405"].map((origin) => nameOf(origin))

        expect(names).toEqual(["refresh_token_4900", "refresh_token_6405"])
    })

    it("stays the plain one where the web has an address of its own, so nobody there is signed out", async () => {
        const nameOf = await build()

        expect(nameOf("https://sim.example.test")).toBe("refresh_token")
    })
})
