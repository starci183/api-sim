import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import { ControlSetupService } from "@modules/platform/simulation"
import { META_VENDOR } from "./vendor.policy"

const SUBJECT: unique symbol = Symbol("meta.sample.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
    const disconnect = () => moduleRef.get(ControlSetupService).app("meta", { webhookUrl: "" })
    return { sim, disconnect }
}

const CONNECTED = { code: "META_APP_CONNECTED" }

afterEach(stopSimulations)

describe("the sample answer at Meta", () => {
    it("shows the words in the chat as the Page's, or under a comment, and calls nobody", async () => {
        const { sim, disconnect } = await build()
        await disconnect()
        const comment = await sim.act("comments", {
            profileId: "p-an",
            postId: "100900000000001_8549465465094605",
            message: "Hi",
        })
        const commentId = isRecord(comment.result) ? String(comment.result.id) : ""

        const chat = await sim.act("sample-answer", { profileId: "p-em", platform: "instagram", text: "Hello" })
        const under = await sim.act("sample-answer", { profileId: "p-an", commentId, text: "Thanks" })

        expect(chat).toMatchObject({ deliveryIds: [], result: { from: "page", text: "Hello" } })
        expect(under).toMatchObject({ deliveryIds: [], result: { profileId: null, parentId: commentId } })
        expect(sim.received).toEqual([])
        await sim.close()
    })

    it("is refused while an app is connected, and for what is not there", async () => {
        const { sim, disconnect } = await build()

        await expect(sim.act("sample-answer", { profileId: "p-an", text: "Hello" })).rejects.toMatchObject(CONNECTED)
        await disconnect()
        for (const input of [
            { profileId: "nobody", text: "Hello" },
            { profileId: "p-an", commentId: "none", text: "Hello" },
            { profileId: "p-an", text: "" },
        ])
            await expect(sim.act("sample-answer", input)).rejects.toHaveProperty(
                "code",
                expect.stringMatching(/^META_(ACTION_INPUT|PROFILE_MISSING|COMMENT_MISSING)$/),
            )
        await sim.close()
    })
})
