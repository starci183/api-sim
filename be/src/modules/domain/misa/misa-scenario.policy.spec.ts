import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { at, misaSale } from "@tests/fixtures/builders/misa.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { MISA_SCENARIOS } from "./misa-scenario.templates"
import { MISA_VENDOR } from "./misa-vendor.policy"

const SUBJECT: unique symbol = Symbol("misa.scenario.policy")

/** The stories, resolved through a testing module, on a stage with MISA alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => MISA_VENDOR },
            ...storyProviders([MISA_VENDOR], [MISA_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof MISA_VENDOR>(SUBJECT)])
}

/** The app sends one voucher as soon as the story waits for it. */
const sendVoucher = async (story: StoryStage): Promise<void> => {
    const harness = story.at("misa")
    if (!harness) return
    const headers = { clientid: harness.settings.values.clientId ?? "" }
    const token = await harness.call("POST", "/apis/amiskt/v1/token", {
        headers,
        json: { access_code: harness.settings.values.accessCode, org_company_code: "demoshop" },
    })
    await harness.call("POST", "/apis/amiskt/v1/save", {
        headers: { ...headers, "x-misa-accesstoken": String(at(token.json, "Data", "access_token")) },
        json: { org_company_code: "demoshop", voucher: [misaSale("story-1")] },
    })
}

const ids = ["misa-booked", "misa-refused", "misa-declined"]

afterEach(stopSimulations)

describe("the stories at MISA AMIS", () => {
    it.each(ids)("%s: without an app it plays to its end and says that none is there", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.map(({ stage }) => stage)).toContain("unconnected")
        await expect(story.heard()).resolves.toEqual([])
        await story.close()
    })

    it.each(ids)("%s: an app that answers 500 leaves the steps missed, and the story goes on", async (id) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.map(({ stage }) => stage)).toContain("missed")
        await story.close()
    })

    it.each([
        ["misa-booked", ["done", "done", "done", "done"]],
        ["misa-refused", ["done", "done", "done"]],
        ["misa-declined", ["done", "done", "done", "done"]],
    ])("%s: an app that sends a voucher sees every step happen", async (id, stages) => {
        const story = await build()
        // MISA wants `Success` in the answer to a callback
        story.at("misa")?.reply(200, '{"Success": true}')
        let sent = false
        const pending: Array<Promise<void>> = []

        const run = await story.play(id, {}, ({ steps }) => {
            const waiting = steps.findIndex(({ stage }) => stage === "running")
            const isSendStep = waiting === (id === "misa-refused" ? 1 : 0)
            if (!sent && isSendStep) {
                sent = true
                pending.push(sendVoucher(story))
            }
        })
        await Promise.all(pending)

        expect(run.steps.map(({ stage }) => stage)).toEqual(stages)
        expect((await story.heard()).map(({ data_type }) => data_type)).toEqual([1])
        await story.close()
    })
})
