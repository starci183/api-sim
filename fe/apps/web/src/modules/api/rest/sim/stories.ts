import { z } from "zod"
import type { DemoStory, StoryRun, StorySpeed } from "@/modules/types"
import { callSimulation } from "./client"

const text = z.object({ vi: z.string(), en: z.string() })

const stories: z.ZodType<Array<DemoStory>> = z.array(
    z.object({
        id: z.string(),
        vendor: z.string(),
        vendors: z.array(z.string()),
        title: text,
        steps: z.array(
            z.object({
                kind: z.enum(["do", "wait", "expect"]),
                vendor: z.string(),
                screen: z.string().nullable(),
                title: text.nullable(),
            }),
        ),
    }),
)

const run: z.ZodType<StoryRun> = z.object({
    id: z.string(),
    scenario: z.string(),
    shop: z.string(),
    profile: z.string(),
    speed: z.literal([1, 3]),
    stage: z.enum(["playing", "finished", "stopped", "failed"]),
    steps: z.array(
        z.object({
            stage: z.enum(["waiting", "running", "done", "missed", "unconnected"]),
            durationMs: z.number().nullable(),
            status: z.number().nullable(),
            reason: z
                .enum(["no-answer", "app-error", "no-failure", "not-sent", "nothing-there", "refused", "sample"])
                .nullable(),
            payment: z.object({ amount: z.number(), content: z.string() }).nullable(),
        }),
    ),
})

const runs: z.ZodType<Array<StoryRun>> = z.array(run)

/** `GET /_sim/scenarios`: the stories of every vendor, and those over several. */
export const getStories = (): Promise<ReadonlyArray<DemoStory>> =>
    callSimulation({ method: "GET", path: "/scenarios", answer: stories })

/** `GET /_sim/scenarios/runs`: the runs at one shop, the newest first. */
export const getStoryRuns = (shop: string): Promise<ReadonlyArray<StoryRun>> =>
    callSimulation({ method: "GET", path: `/scenarios/runs?shop=${encodeURIComponent(shop)}`, answer: runs })

/** `POST /_sim/scenarios/:id/runs`: begins a story and answers its run at once. */
export const postStoryRun = (story: string, shop: string, speed: StorySpeed): Promise<StoryRun> =>
    callSimulation({
        method: "POST",
        path: `/scenarios/${encodeURIComponent(story)}/runs`,
        body: { shop, speed },
        answer: run,
    })

/** `DELETE /_sim/scenarios/runs/:run`: ends a run where it is. */
export const deleteStoryRun = (id: string): Promise<StoryRun> =>
    callSimulation({ method: "DELETE", path: `/scenarios/runs/${encodeURIComponent(id)}`, answer: run })
