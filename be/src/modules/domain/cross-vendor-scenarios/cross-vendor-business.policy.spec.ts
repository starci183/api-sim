import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { pollingApp } from "@tests/fixtures/builders/booking.builder"
import { at, misaSale } from "@tests/fixtures/builders/misa.builder"
import {
    openStory,
    storyProviders,
    type HeardBody,
    type StoryPlace,
    type StoryStage,
} from "@tests/fixtures/builders/story.builder"
import { valueAt } from "@tests/fixtures/builders/telegram.builder"
import { BOOKING_SCENARIOS, BOOKING_VENDOR } from "@modules/domain/booking"
import { DYNAMICS365_VENDOR } from "@modules/domain/dynamics365"
import { META_VENDOR } from "@modules/domain/meta"
import { MISA_VENDOR } from "@modules/domain/misa"
import type { ScenarioRunView } from "@modules/domain/scenarios"
import { SEPAY_VENDOR } from "@modules/domain/sepay"
import { ZALO_VENDOR } from "@modules/domain/zalo"
import { CROSS_VENDOR_SCENARIOS } from "./cross-vendor-scenario.templates"

const SUBJECT: unique symbol = Symbol("cross.vendor.business.policy")
const PAGE = "100900000000001"

/** What the app of the specs writes: first an answer, then the deposit with its code. */
const WORDS = {
    "across-hotel-stay": ["Yes, we can.", "The deposit is 600.000, write DC9001."],
    "across-car-deposit": ["Yes, by instalments.", "Please send 20.000.000 as a deposit, write XE9001."],
} as const

type Story = keyof typeof WORDS

const STORIES: ReadonlyArray<Story> = ["across-hotel-stay", "across-car-deposit"]

/** The two business stories on a stage with the vendors they reach, with a token at Zalo and a followed Page. */
const build = async () => {
    const vendors = [ZALO_VENDOR, META_VENDOR, SEPAY_VENDOR, BOOKING_VENDOR, MISA_VENDOR, DYNAMICS365_VENDOR]
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => vendors },
            ...storyProviders(vendors, [CROSS_VENDOR_SCENARIOS, BOOKING_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, moduleRef.get<typeof vendors>(SUBJECT))
    Object.assign(Object(story.at("zalo")?.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-03-01T00:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    const meta = story.at("meta")
    await meta?.call("POST", `/${PAGE}/subscribed_apps`, {
        json: { access_token: meta.settings.values.pageToken, subscribed_fields: "messages,feed" },
    })
    await story.at("booking")?.configure({ notificationAuth: "basic" })
    // one receiver stands behind every vendor: SePay reads `success` in the answer, MISA reads `Success`
    story.at("misa")?.reply(200, '{"success": true, "Success": true}')
    return story
}

/** Writes back where a customer's word came from; null for a webhook that is no word of a customer. */
const writerOf = (body: HeardBody, place: StoryPlace): ((text: string) => Promise<unknown>) | null => {
    if (body.event_name === "user_send_text") {
        const user_id = valueAt(body, "sender", "id")
        return (text) =>
            Promise.resolve(
                place("zalo")?.call("POST", "/v3.0/oa/message/cs", {
                    headers: { access_token: "access-a" },
                    json: { recipient: { user_id }, message: { text } },
                }),
            )
    }
    const comment = valueAt(body, "entry", 0, "changes", 0, "value")
    const message = valueAt(body, "entry", 0, "messaging", 0)
    const isComment = valueAt(comment, "verb") === "add"
    if (
        !isComment &&
        (valueAt(message, "message", "text") === undefined || valueAt(message, "message", "is_echo") === true)
    )
        return null
    const recipient = isComment
        ? { comment_id: valueAt(comment, "comment_id") }
        : { id: valueAt(message, "sender", "id") }
    return (text) =>
        Promise.resolve(
            place("meta")?.call("POST", "/me/messages", {
                json: { access_token: place("meta")?.settings.values.pageToken, recipient, message: { text } },
            }),
        )
}

/** The app behind the chats: it answers the first word, sends the deposit after the second and confirms the money. */
const chatOf = (words: readonly [string, string]) => {
    let heard = 0
    let customer: ((text: string) => Promise<unknown>) | null = null
    return async (body: HeardBody, place: StoryPlace): Promise<void> => {
        if (body.transferType === "in") {
            await customer?.("We have your deposit.")
            return
        }
        const write = writerOf(body, place)
        if (write === null) return
        customer = write
        const [answer, deposit] = words
        await write(heard++ === 0 ? answer : deposit)
    }
}

/** The app asks MISA for the voucher of the deposit. */
const sendVoucher = async (story: StoryStage): Promise<void> => {
    const misa = story.at("misa")
    if (!misa) return
    const headers = { clientid: misa.settings.values.clientId ?? "" }
    const token = await misa.call("POST", "/apis/amiskt/v1/token", {
        headers,
        json: { access_code: misa.settings.values.accessCode, org_company_code: "demoshop" },
    })
    await misa.call("POST", "/apis/amiskt/v1/save", {
        headers: { ...headers, "x-misa-accesstoken": String(at(token.json, "Data", "access_token")) },
        json: { org_company_code: "demoshop", voucher: [misaSale("story-deposit")] },
    })
}

/** The app records the customer as a lead. */
const openLead = async (story: StoryStage): Promise<void> => {
    const dynamics = story.at("dynamics365")
    if (!dynamics) return
    const { tenantId, clientId, clientSecret } = dynamics.settings.values
    const token = await dynamics.call("POST", `/${tenantId ?? ""}/oauth2/v2.0/token`, {
        form: {
            grant_type: "client_credentials",
            client_id: clientId ?? "",
            client_secret: clientSecret ?? "",
            scope: "https://demo.crm.dynamics.com/.default",
        },
    })
    await dynamics.call("POST", "/api/data/v9.2/leads", {
        headers: { authorization: `Bearer ${String(at(token.json, "access_token"))}` },
        json: { subject: "Hold the white car" },
    })
}

/** Where in each story the app is expected to do what no chat asks it for. */
const DUE = {
    "across-hotel-stay": { step: 15, work: sendVoucher },
    "across-car-deposit": { step: 7, work: openLead },
} as const

/** What the app does when the chats are quiet: its round at Booking.com, and once the voucher or the lead when its turn comes. */
const roundsOf = (story: StoryStage, id: Story) => {
    const poll = pollingApp(story)
    const { step, work } = DUE[id]
    let isDone = false
    return async ({ steps }: ScenarioRunView) => {
        await poll()
        if (isDone || steps[step]?.stage !== "running") return
        isDone = true
        await work(story)
    }
}

afterEach(stopSimulations)

describe("the stories of a hotel and of a car dealer", () => {
    it.each(STORIES)("%s: without an app the samples carry it to its end", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.map(({ stage }) => stage)).toContain("unconnected")
        await story.close()
    })

    it.each([
        ["across-hotel-stay", 600_000, "DC9001"],
        ["across-car-deposit", 20_000_000, "XE9001"],
    ] as const)(
        "%s: an app that does its part sees every step happen, the deposit as it asked",
        async (id, amount, content) => {
            const story = await build()
            story.connect(chatOf(WORDS[id]))

            const run = await story.play(id, {}, roundsOf(story, id))

            expect(run.steps.filter(({ stage }) => stage !== "done")).toEqual([])
            expect(run.steps.flatMap(({ payment }) => payment ?? [])).toEqual([{ amount, content }])
            await story.close()
        },
    )
})
