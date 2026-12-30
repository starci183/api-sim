import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { TIKTOK_SCENARIOS } from "./tiktok-scenario.templates"
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

const SUBJECT: unique symbol = Symbol("tiktok.scenario.policy")
const LATER = "2026-02-15T03:00:00.000Z"

/** The stories, resolved through a testing module, on a stage with TikTok where An allowed an app, or nobody did. */
const build = async (isAllowed: boolean) => {
    const vendor: typeof TIKTOK_VENDOR = {
        ...TIKTOK_VENDOR,
        seed: (now, opening) => {
            const state = TIKTOK_VENDOR.seed(now, opening)
            if (isAllowed)
                state.grants.push({
                    profileId: "p-an",
                    scopes: ["video.publish"],
                    at: now.toISOString(),
                    accessToken: "act.an",
                    accessExpiresAt: LATER,
                    accessValid: true,
                    renewalToken: "rft.an",
                    refreshExpiresAt: LATER,
                })
            return state
        },
    }
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => vendor }, ...storyProviders([vendor], [TIKTOK_SCENARIOS])],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof vendor>(SUBJECT)])
}

/** Plays a story while a person publishes one video from the app, once the story waits for it. */
const playPublishing = (story: StoryStage, id: string) => {
    let isSent = false
    return story.play(id, {}, async () => {
        if (isSent) return
        isSent = true
        await story.at("tiktok")?.call("POST", "/v2/post/publish/video/init/", {
            headers: { authorization: "Bearer act.an" },
            json: {
                post_info: { privacy_level: "SELF_ONLY", brand_content_toggle: false, brand_organic_toggle: false },
                source_info: { source: "PULL_FROM_URL", video_url: "https://media.example.test/a.mp4" },
            },
        })
    })
}

const told = [
    ["tiktok-published", "video.publish.completed"],
    ["tiktok-rejected", "video.upload.failed"],
    ["tiktok-revoked", "authorization.removed"],
] as const

afterEach(stopSimulations)

describe("the stories at TikTok", () => {
    it.each(told)("%s: the app hears of it once, and every step happens", async (id, event) => {
        const story = await build(true)

        const run = await playPublishing(story, id)

        expect((await story.heard()).map((body) => body.event)).toEqual([event])
        expect(new Set(run.steps.map(({ stage }) => stage))).toEqual(new Set(["done"]))
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is said to have, and the story ends", async (id, event) => {
        const story = await build(true)
        story.breakApp()

        const run = await playPublishing(story, id)

        expect((await story.heard())[0]?.event).toBe(event)
        expect(run.stage).toBe("finished")
        expect(run.steps.at(-1)).toMatchObject({ stage: "missed", reason: "app-error", status: 500 })
        await story.close()
    })

    it("without an app a sample video is published, and TikTok waits for the story to finish it", async () => {
        const story = await build(false)
        await story.disconnect()

        const run = await story.play("tiktok-published")

        expect(run.steps.map(({ stage, reason }) => reason ?? stage)).toEqual(["sample", "done", "done", "unconnected"])
        expect(story.at("tiktok")?.state).toHaveProperty("publishes.0.status", "PUBLISH_COMPLETE")
        expect(story.at("tiktok")?.settings.values.autoFinish).toBe("true")
        await expect(story.heard()).resolves.toEqual([])
        await story.close()
    })

    it("tiktok-revoked: says that there is no account to remove the app from", async () => {
        const story = await build(false)

        const run = await story.play("tiktok-revoked")

        expect(run.steps[0]).toMatchObject({ stage: "missed", reason: "nothing-there" })
        await story.close()
    })
})
