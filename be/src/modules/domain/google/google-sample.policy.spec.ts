import { Test } from "@nestjs/testing"
import { googleSignedIn } from "@tests/fixtures/builders/google.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"

const SUBJECT: unique symbol = Symbol("google.sample.policy")
const LOCATION = "10000000000000000001"
const CONNECTED = { code: "GOOGLE_APP_CONNECTED" }

/** Google where An allowed an app these scopes. */
const build = async (scopes: ReadonlyArray<string>) => {
    const vendor = googleSignedIn(scopes)
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...simulationProviders(vendor)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof vendor>(SUBJECT))
}

afterEach(stopSimulations)

describe("the sample reply at Google", () => {
    it("stands under the review, also beside an app that only reads calendars", async () => {
        const sim = await build(["https://www.googleapis.com/auth/calendar"])

        const answer = await sim.act("sample-answer", { locationId: LOCATION, profileId: "p-binh", text: "Thanks" })

        expect(answer).toMatchObject({ deliveryIds: [], result: { reviewReply: { comment: "Thanks" } } })
        await sim.close()
    })

    it("is refused once an app may answer reviews, and where there is no review", async () => {
        const connected = await build(["https://www.googleapis.com/auth/business.manage"])
        const free = await build([])

        const input = { locationId: LOCATION, profileId: "p-binh", text: "Thanks" }
        await expect(connected.act("sample-answer", input)).rejects.toMatchObject(CONNECTED)
        await expect(free.act("sample-answer", { ...input, profileId: "p-em" })).rejects.toMatchObject({
            code: "GOOGLE_REVIEW_MISSING",
        })
        await expect(free.act("sample-answer", { ...input, locationId: "1" })).rejects.toMatchObject({
            code: "GOOGLE_REVIEW_MISSING",
        })
        await connected.close()
        await free.close()
    })
})
