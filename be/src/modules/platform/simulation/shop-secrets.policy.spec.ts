import { timingSafeEqual } from "node:crypto"
import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import { SIM_ACTIVITY, type SimActivityService } from "@modules/platform/sim-activity"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { OPERATOR, SECRET_ACCOUNT, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { twoShops } from "@tests/fixtures/builders/world.builder"
import { ControlSetupService } from "./control-setup.service"
import { ControlShopService } from "./control-shop.service"
import { ControlViewService } from "./control-view.service"
import { ControlWorldService } from "./control-world.service"
import { SimulationStoreService } from "./simulation-store.service"

/** A secret a person typed in, maybe a real one: it opens the vendor's API and comes out of no door. */

const SUBJECT: unique symbol = Symbol("simulation.shop-secrets")

const SECRET = "Qx7+typed/WXYZ"
const LAST = "WXYZ"
const FIRST = "tiem-mau"

const isSame = (left: string, right: string): boolean =>
    left.length === right.length && timingSafeEqual(Buffer.from(left), Buffer.from(right))

/** A vendor that lets a call in by the secret, and copies all it is told of the account into its data. */
const served: SimulationVendor = simulationVendor({
    account: SECRET_ACCOUNT,
    seed: (_now, { place }) => ({ seen: place?.fields }),
    dress: (state, _shop, place) => {
        if (isRecord(state)) Object.assign(state, { dressed: place?.fields })
    },
    routes: [
        {
            method: "POST",
            pattern: "/rooms",
            access: "open",
            handle: ({ headers }, { place }) => {
                const secret = place?.fields.apiKeySecret ?? ""
                return { status: secret !== "" && isSame(headers["x-secret"] ?? "", secret) ? 200 : 401 }
            },
        },
    ],
})

const setTo = (apiKeySecret: string) => ({ places: { sample: { fields: { apiKeySecret } } } })

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => served }, ...simulationProviders(served)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<SimulationVendor>(SUBJECT))
    const shops = moduleRef.get(ControlShopService)
    const enter = async (secret: string) =>
        (await sim.call("POST", "/rooms", { headers: { "x-secret": secret } })).status
    return {
        sim,
        shops,
        enter,
        view: moduleRef.get(ControlViewService),
        setup: moduleRef.get(ControlSetupService),
        worlds: moduleRef.get(ControlWorldService),
        store: moduleRef.get(SimulationStoreService),
        told: () => jest.mocked(moduleRef.get<SimActivityService>(SIM_ACTIVITY).publish).mock.calls.flat(),
    }
}

afterEach(stopSimulations)

describe("a secret of a shop's account", () => {
    it("opens the vendor's API once it is set, and an account without one lets nobody in", async () => {
        const { shops, enter } = await build()
        const before = [await enter(""), await enter(SECRET)]

        await shops.update(FIRST, setTo(SECRET))

        expect(before).toEqual([401, 401])
        expect([await enter(SECRET), await enter("another-secret")]).toEqual([200, 401])
    })

    it("is told by the shop calls only as set or not", async () => {
        const { shops } = await build()

        const [unset] = await shops.list(OPERATOR, FIRST)
        const changed = await shops.update(FIRST, setTo(SECRET))
        const made = await shops.create({ name: "Second", ...setTo(`${SECRET}2`) }, OPERATOR)
        const all = await shops.list(OPERATOR)

        expect(unset?.places.sample?.secrets).toEqual({ apiKeySecret: false })
        expect(changed.places.sample?.secrets).toEqual({ apiKeySecret: true })
        expect(changed.places.sample?.fields).toEqual({ propertyId: "100001", code: "sample-code" })
        expect(JSON.stringify([changed, made, all])).not.toContain(LAST)
    })

    it("does not stand in the vendor's view, its data or the list of vendors", async () => {
        const { shops, view } = await build()
        await shops.update(FIRST, setTo(SECRET))

        const [vendor, vendors] = await Promise.all([view.vendor("sample"), view.vendors()])

        expect(vendor.accountForm?.fields.map(({ key, isSecret }) => [key, isSecret])).toEqual([
            ["propertyId", false],
            ["code", false],
            ["apiKeySecret", true],
        ])
        expect(vendor.state).toMatchObject({ dressed: { propertyId: "100001" } })
        expect(JSON.stringify([vendor, vendors])).not.toContain(LAST)
    })

    it("leaves no trace in the log, whichever way a call carries it, nor does the one before it", async () => {
        const { sim, shops } = await build()
        await shops.update(FIRST, setTo(SECRET))
        await shops.update(FIRST, setTo("another-secret"))
        const basic = Buffer.from(`100001:${SECRET}`).toString("base64")

        await sim.call("POST", "/rooms", {
            headers: { "x-secret": SECRET, authorization: `Basic ${basic}` },
            query: { key: SECRET },
            json: { note: `it is ${SECRET}` },
        })
        await sim.call("POST", "/rooms", { form: { key: SECRET }, headers: { authorization: `Bearer ${SECRET}` } })

        const written = JSON.stringify(await sim.log())
        expect(written).toContain("it is ****")
        expect(written).toContain("Basic ****")
        for (const part of [LAST, "WXYZ".toLowerCase(), basic.slice(-4), encodeURIComponent(SECRET)])
            expect(written).not.toContain(part)
    })

    it("is not repeated where it is refused", async () => {
        const { shops, worlds, enter } = await build()
        const wrong = `not a secret ${LAST}`
        const file = twoShops()
        const [first, other] = file.shops
        const refusedFile = { ...file, shops: [{ ...first, ...setTo(wrong) }, other] }

        const [byCall, byLoad] = await Promise.allSettled([shops.update(FIRST, setTo(wrong)), worlds.load(refusedFile)])
        const said = await worlds.check(refusedFile)

        expect([byCall.status, byLoad.status]).toEqual(["rejected", "rejected"])
        expect(said.problems).toMatchObject([{ at: "shops[0].places.sample.fields.apiKeySecret", code: "form" }])
        const reasons = [byCall, byLoad].map((one): unknown => (one.status === "rejected" ? one.reason : null))
        expect(JSON.stringify([reasons, said])).not.toContain(LAST)
        expect(await enter(wrong)).toBe(401)
    })
})

describe("a secret of a shop's account over time", () => {
    it("is in no download, with keys or without, and the shop is saved without it", async () => {
        const { shops, worlds, store } = await build()
        await shops.update(FIRST, setTo(SECRET))

        const files = [await worlds.file(OPERATOR), await worlds.file(OPERATOR, true)]

        expect(JSON.stringify([files, store.shops(), store.world()])).not.toContain(LAST)
        expect(JSON.stringify(files)).not.toContain("apiKeySecret")
    })

    it("stays over a reset and over the load of a file with the same shop", async () => {
        const { shops, setup, worlds, enter } = await build()
        await shops.update(FIRST, setTo(SECRET))

        await setup.reset()
        const afterReset = await enter(SECRET)
        await worlds.load(await worlds.file(OPERATOR))
        const afterLoad = await enter(SECRET)
        await setup.reset()

        expect([afterReset, afterLoad, await enter(SECRET)]).toEqual([200, 200, 200])
    })

    it("may come with a file, which then counts as one with keys, and is not kept in the loaded world", async () => {
        const { worlds, store, enter } = await build()
        const file = twoShops()
        const [first, other] = file.shops

        const plain = await worlds.check(file)
        const loaded = await worlds.load({ ...file, shops: [{ ...first, ...setTo(SECRET) }, other] })

        expect([plain.hasKeys, loaded.hasKeys]).toEqual([false, true])
        expect(await enter(SECRET)).toBe(200)
        expect(JSON.stringify(store.world())).not.toContain(LAST)
    })

    it("goes with an empty text, and with its shop", async () => {
        const { shops, store, enter } = await build()
        const second = await shops.create({ name: "Second", ...setTo(`${SECRET}2`) }, OPERATOR)
        await shops.update(FIRST, setTo(SECRET))

        const cleared = await shops.update(FIRST, setTo(""))
        await shops.remove(second.id)

        expect(cleared.places.sample?.secrets).toEqual({ apiKeySecret: false })
        expect(await enter(SECRET)).toBe(401)
        expect(store.secretValues([FIRST])).toEqual([])
    })
})

describe("a secret of a shop's account on the live stream", () => {
    it("is in no frame of the live stream, whatever is done with it", async () => {
        const { sim, shops, told } = await build()
        await shops.update(FIRST, setTo("another-secret"))
        await shops.update(FIRST, setTo(SECRET))
        await Promise.allSettled([shops.update(FIRST, setTo(`not a secret ${LAST}`))])
        await sim.call("POST", "/rooms", { headers: { "x-secret": SECRET }, json: { key: SECRET } })
        await sim.call("POST", `/rooms/${encodeURIComponent(SECRET)}`, { query: { key: SECRET } })

        const paths = told().flatMap((frame) => (frame.type === "call" ? [frame.path] : []))
        expect(paths).toEqual(["/rooms", "/rooms/****"])
        expect(JSON.stringify(told())).not.toContain(LAST)
    })
})
