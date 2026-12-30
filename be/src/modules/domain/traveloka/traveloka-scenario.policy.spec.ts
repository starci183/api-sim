import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { TRAVELOKA_SCENARIOS } from "./traveloka-scenario.templates"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"
import type { TravelokaState } from "./traveloka.contracts"

const SUBJECT: unique symbol = Symbol("traveloka.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Traveloka alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR },
            ...storyProviders([TRAVELOKA_VENDOR], [TRAVELOKA_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT)])
}

/** The message of each webhook the app got, by the XML it carried. */
const heard = (story: StoryStage): Array<string> =>
    (story.at("traveloka")?.received ?? []).map(({ body }) => {
        if (body.includes("OTA_HotelAvailRQ")) return "look"
        return /ResStatus="(\w+)"/.exec(body)?.[1] ?? "other"
    })

const isHotel = (value: unknown): value is TravelokaState => isRecord(value) && Array.isArray(value.bookings)

/** What an app does once a double room is booked: it stops the sale. The push itself has a spec of its own. */
const stopsTheDoubleRoom = (story: StoryStage) => (): void => {
    const state = story.at("traveloka")?.state
    if (!isHotel(state)) return
    const [booking] = state.bookings
    if (booking?.stay.roomTypeCode !== "502" || state.ari.length > 0) return
    const night = { roomTypeCode: "502", ratePlanCode: "", date: booking.stay.checkIn, bookingLimit: 0 }
    state.ari = [{ ...night, closed: false, closedToArrival: false, closedToDeparture: false }]
}

const told = [
    ["traveloka-book", ["look", "Commit"]],
    ["traveloka-change-dates", ["Commit", "Modify"]],
    ["traveloka-cancel", ["Commit", "Cancel"]],
    ["traveloka-sold-out", ["Commit", "look"]],
] as const

afterEach(stopSimulations)

describe("the stories at Traveloka", () => {
    it.each(told)(
        "%s: an app that answers gets the messages in order, and every step happens",
        async (id, expected) => {
            const story = await build()

            story.at("traveloka")?.reply(200, "<OTA_HotelResNotifRS><Success/></OTA_HotelResNotifRS>")

            const run = await story.play(id, {}, stopsTheDoubleRoom(story))

            expect(heard(story)).toEqual(expected)
            expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
                "finished",
                ...run.steps.map(() => "done"),
            ])
            await story.close()
        },
    )

    it.each(told)("%s: without an app nothing is sent, and the story comes to its end", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        expect(heard(story)).toEqual([])
        expect(run.stage).toBe("finished")
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is told of it, and the story goes on", async (id, expected) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        expect(new Set(heard(story))).toEqual(new Set(expected))
        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ stage }) => stage === "missed").length).toBeGreaterThan(0)
        await story.close()
    })
})
