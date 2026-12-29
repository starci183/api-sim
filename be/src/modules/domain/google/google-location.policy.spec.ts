import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { googleSignedIn } from "@tests/fixtures/builders/google.builder"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { businessAccountOf } from "./google-business.policy"
import { GOOGLE_MESSAGES } from "./messages/google.messages"

const SUBJECT: unique symbol = Symbol("google.location.policy")
const MANAGE = "https://www.googleapis.com/auth/business.manage"
const ACCOUNT = `accounts/${businessAccountOf("p-an")}`
const TEXTS = GOOGLE_MESSAGES.vi
const LOCATIONS = `/v1/${ACCOUNT}/locations`

/** The account and location calls on the harness, with An signed in. */
const build = async (scope = MANAGE) => {
    const vendor = googleSignedIn([scope])
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
}

const get = async (sim: SimulationHarness, path: string, query: Record<string, string> = {}) => {
    const { status, json } = await sim.call("GET", path, { headers: { authorization: "Bearer ya29.an" }, query })
    return { status, json }
}

/** Gives An two more locations, `2` and `3`. */
const addLocations = (sim: SimulationHarness) => {
    const locations = isRecord(sim.state) ? sim.state.locations : undefined
    if (!Array.isArray(locations)) return
    const first: unknown = locations[0]
    if (isRecord(first)) locations.push({ ...first, id: "2", title: "Two" }, { ...first, id: "3", title: "Three" })
}

afterEach(stopSimulations)

describe("the accounts of a person", () => {
    it("is the one personal account, by its name", async () => {
        const sim = await build()

        await expect(get(sim, "/v1/accounts", { pageSize: "20" })).resolves.toEqual({
            status: 200,
            json: {
                accounts: [
                    {
                        name: ACCOUNT,
                        accountName: SEED_NAMES["p-an"],
                        type: "PERSONAL",
                        verificationState: "UNVERIFIED",
                        vettedState: "NOT_VETTED",
                    },
                ],
            },
        })
        await sim.close()
    })

    it("has none of another type or under a parent, and refuses what it cannot read", async () => {
        const sim = await build()

        const empty = [
            await get(sim, "/v1/accounts", { filter: "type=ORGANIZATION" }),
            await get(sim, "/v1/accounts", { parentAccount: ACCOUNT }),
        ]
        const refused = [
            await get(sim, "/v1/accounts", { filter: "name=x" }),
            await get(sim, "/v1/accounts", { pageSize: "many" }),
            await get(sim, "/v1/accounts", { pageToken: "x" }),
        ]

        expect(empty).toEqual([
            { status: 200, json: {} },
            { status: 200, json: {} },
        ])
        expect(refused.map(({ status }) => status)).toEqual([400, 400, 400])
        await sim.close()
    })

    it("needs business.manage: the old scope opens reviews only", async () => {
        const sim = await build("https://www.googleapis.com/auth/plus.business.manage")

        expect((await get(sim, "/v1/accounts")).status).toBe(403)
        await sim.close()
    })
})

describe("the locations of an account", () => {
    it("gives the fields of the mask, the name without the account", async () => {
        const sim = await build()
        const json = { locations: [{ name: "locations/10000000000000000001", title: TEXTS["seed.shop"] }] }

        await expect(get(sim, LOCATIONS, { readMask: "name,title", pageSize: "100" })).resolves.toEqual({
            status: 200,
            json,
        })
        await expect(get(sim, "/v1/accounts/-/locations", { readMask: "name,title" })).resolves.toEqual({
            status: 200,
            json,
        })
        await sim.close()
    })

    it("pages without repeating one", async () => {
        const sim = await build()
        addLocations(sim)

        const first = await get(sim, LOCATIONS, { readMask: "title", pageSize: "2" })
        const second = await get(sim, LOCATIONS, { readMask: "title", pageSize: "2", pageToken: "2" })

        expect(first.json).toEqual({ locations: [{ title: TEXTS["seed.shop"] }, { title: "Two" }], nextPageToken: "2" })
        expect(second.json).toEqual({ locations: [{ title: "Three" }] })
        await sim.close()
    })

    it("refuses a call without a mask, with a wrong one, a wrong page or a sort it does not do", async () => {
        const sim = await build()
        const readMask = "name"

        const answers = [
            await get(sim, LOCATIONS),
            await get(sim, LOCATIONS, { readMask: "name,owner" }),
            await get(sim, LOCATIONS, { readMask, pageToken: "9" }),
            await get(sim, LOCATIONS, { readMask, pageSize: "x" }),
            await get(sim, LOCATIONS, { readMask, orderBy: "title" }),
        ]

        expect(answers.map(({ status }) => status)).toEqual([400, 400, 400, 400, 400])
        await sim.close()
    })

    it("answers 403 for the account of somebody else", async () => {
        const sim = await build()
        const path = `/v1/accounts/${businessAccountOf("p-binh")}/locations`

        expect((await get(sim, path, { readMask: "name" })).status).toBe(403)
        await sim.close()
    })
})

describe("one location", () => {
    it("answers the fields asked for, and of a field only the part that was named", async () => {
        const sim = await build()

        const answer = await get(sim, "/v1/locations/10000000000000000001", {
            readMask:
                "phoneNumbers.primaryPhone,storefrontAddress.regionCode,storefrontAddress.addressLines,websiteUri,title.x",
        })

        expect(answer).toEqual({
            status: 200,
            json: {
                phoneNumbers: { primaryPhone: "+84 900 000 001" },
                storefrontAddress: {
                    regionCode: "VN",
                    addressLines: [TEXTS["seed.shopStreet"]],
                },
            },
        })
        await sim.close()
    })

    it("answers 403 for one that is not the caller's and 400 without a mask", async () => {
        const sim = await build()

        expect((await get(sim, "/v1/locations/9", { readMask: "name" })).status).toBe(403)
        expect((await get(sim, "/v1/locations/10000000000000000001")).status).toBe(400)
        await sim.close()
    })
})
