import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import type { MetaState } from "./meta.contracts"
import { META_VENDOR } from "./vendor.policy"

const PAGE = "100900000000001"

const SUBJECT: unique symbol = Symbol("meta.actions.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const start = async (): Promise<SimulationHarness> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
}

const isState = (value: unknown): boolean => isRecord(value) && Array.isArray(value.pages)

const assertState: (value: unknown) => asserts value is MetaState = (value) => {
    expect(isState(value)).toBe(true)
}

afterEach(stopSimulations)
/** A simulator whose Page sends the app everything it can. */
const subscribed = async (): Promise<SimulationHarness> => {
    const sim = await start()
    await sim.call("POST", `/${PAGE}/subscribed_apps`, {
        form: {
            access_token: sim.settings.values.pageToken ?? "",
            subscribed_fields: "messages,feed,leadgen,comments,message_reads",
        },
    })
    return sim
}

describe("control actions", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await subscribed()
        sim.received.length = 0
    })
    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const lastBody = (): string => sim.received.at(-1)?.body ?? ""

    it("sends feed events for a comment added, edited and removed", async () => {
        const postId = state().posts[0]?.id ?? ""
        await sim.act("comments", { profileId: "p-an", postId, message: "a" })
        const id = state().posts[0]?.comments.at(-1)?.id ?? ""
        expect(lastBody()).toContain('"verb":"add"')
        await sim.act("comments-edit", { commentId: id, message: "b" })
        expect(lastBody()).toContain('"verb":"edited"')
        await sim.act("comments-delete", { commentId: id })
        expect(lastBody()).toContain('"verb":"remove"')
        expect(state().posts[0]?.comments.some((one) => one.id === id)).toBe(false)
    })

    it("sends Instagram events, with the comment id key the settings choose", async () => {
        await sim.act("messages", { profileId: "p-chi", platform: "instagram", text: "a" })
        expect(lastBody()).toContain('"object":"instagram"')
        const postId = state().posts.find((one) => one.platform === "instagram")?.id
        await sim.act("comments", { profileId: "p-em", postId, message: "a" })
        expect(lastBody()).toContain('"field":"comments"')
        expect(lastBody()).toContain('"id":"18')
        await sim.configure({ instagramCommentId: "comment_id" })
        await sim.act("comments", { profileId: "p-em", postId, message: "b" })
        expect(lastBody()).toContain('"comment_id":"18')
    })

    it("sends feed and leadgen events for a Page post and a lead", async () => {
        await sim.act("posts", { message: "a", image: true })
        expect(lastBody()).toContain('"item":"photo"')
        await sim.act("posts", { message: "b", platform: "instagram" })
        await sim.act("leads", { profileId: "p-an" })
        expect(lastBody()).toContain('"field":"leadgen"')
        await sim.act("messages", { profileId: "p-dung", image: true })
        expect(lastBody()).toContain('"attachments"')
    })
})

describe("control actions of the owner of the Page", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await subscribed()
        sim.received.length = 0
    })
    afterEach(() => sim.close())

    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const lastBody = (): string => sim.received.at(-1)?.body ?? ""

    it("tells the app of a reply the owner writes, of a comment hidden and of one shown again", async () => {
        const postId = state().posts[0]?.id ?? ""
        const { result } = await sim.act("comments", { profileId: "p-an", postId, message: "a" })
        const commentId = isRecord(result) ? result.id : ""

        await sim.act("comments-reply", { commentId, message: "b" })
        expect(state().posts[0]?.comments.at(-1)).toMatchObject({ profileId: null, parentId: commentId, message: "b" })
        expect(lastBody()).toContain(`"from":{"id":"${PAGE}"`)
        expect(lastBody()).toContain('"verb":"add"')

        await sim.act("comments-hide", { commentId })
        expect(lastBody()).toContain('"verb":"hide"')
        const again = await sim.act("comments-hide", { commentId, hidden: true })
        expect(again.deliveryIds).toEqual([])
        await sim.act("comments-hide", { commentId, hidden: false })
        expect(lastBody()).toContain('"verb":"unhide"')
        expect(state().posts[0]?.comments.find((one) => one.id === commentId)?.hidden).toBe(false)
    })

    it("does not hide what the Page wrote itself", async () => {
        const postId = state().posts[0]?.id ?? ""
        const asked = await sim.act("comments", { profileId: "p-an", postId, message: "a" })
        const commentId = isRecord(asked.result) ? asked.result.id : ""
        const own = await sim.act("comments-reply", { commentId, message: "b" })

        await expect(
            sim.act("comments-hide", { commentId: isRecord(own.result) ? own.result.id : "" }),
        ).rejects.toMatchObject({ code: "META_OWN_COMMENT_HIDDEN" })
    })
})

describe("refused control actions", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await subscribed()
        sim.received.length = 0
    })
    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }

    it.each([
        ["messages", { profileId: "nobody", text: "a" }, "META_PROFILE_MISSING"],
        ["messages", { profileId: "p-an" }, "META_ACTION_INPUT"],
        ["messages", { profileId: "p-an", text: "a", pageId: "1" }, "META_PAGE_MISSING"],
        ["read", { conversationId: "x" }, "META_CONVERSATION_MISSING"],
        ["comments", { profileId: "p-an", postId: "x", message: "a" }, "META_POST_MISSING"],
        ["comments-edit", { commentId: "x", message: "a" }, "META_COMMENT_MISSING"],
        ["comments-reply", { commentId: "x", message: "a" }, "META_COMMENT_MISSING"],
        ["comments-hide", { commentId: "x" }, "META_COMMENT_MISSING"],
        ["leads", { profileId: "p-an", formId: "x" }, "META_LEAD_FORM_MISSING"],
        ["sign-in", { requestId: "x", allow: true }, "META_PAGE_CLOSED"],
        ["sign-in", { requestId: "x" }, "META_ACTION_INPUT"],
        ["posts", { message: 5 }, "META_ACTION_INPUT"],
    ])("refuses %s with a wrong body", async (name, input, code) => {
        await expect(sim.act(name, input)).rejects.toHaveProperty("code", code)
    })

    it("refuses a message of a blocked customer and unblocks", async () => {
        const conversationId = state().conversations[0]?.id
        await sim.act("block", { conversationId })
        await expect(sim.act("messages", { profileId: "p-an", text: "a" })).rejects.toMatchObject({
            code: "META_CUSTOMER_BLOCKED_PAGE",
        })
        await sim.act("block", { conversationId, blocked: false })
        expect((await sim.act("messages", { profileId: "p-an", text: "a" })).deliveryIds).toHaveLength(1)
    })
})
