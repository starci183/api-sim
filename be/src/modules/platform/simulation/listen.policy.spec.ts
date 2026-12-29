import { Test } from "@nestjs/testing"
import { hostList, listenAddress } from "./listen.policy"

const LISTEN_POLICY: unique symbol = Symbol("simulation.listen")

/** The policy under test, resolved through a testing module. */
interface ListenPolicy {
    readonly hostList: typeof hostList
    readonly listenAddress: typeof listenAddress
}

const build = async (): Promise<ListenPolicy> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: LISTEN_POLICY, useValue: { hostList, listenAddress } }],
    }).compile()
    return moduleRef.get<ListenPolicy>(LISTEN_POLICY)
}

describe("listen rules", () => {
    it("listens on this machine only when nothing is declared", async () => {
        const subject = await build()

        expect(subject.listenAddress(undefined)).toBe("127.0.0.1")
        expect(subject.listenAddress("0.0.0.0")).toBe("0.0.0.0")
    })

    it("allows no extra webhook host unless one is listed", async () => {
        const subject = await build()

        expect(subject.hostList(undefined)).toEqual([])
        expect(subject.hostList(" Host.Docker.Internal ,, app ")).toEqual(["host.docker.internal", "app"])
    })
})
