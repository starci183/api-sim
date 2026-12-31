import { callDbFunction } from "@modules/platform/database"
import { useTestWorld } from "../../world/use-test-world"
import { answerOnZalo, postOnPage } from "../../../../../ext/docs/end-to-end/api-sim-app"
import { openSimShop } from "../../../../../ext/docs/end-to-end/api-sim-test"

const FROM_SCREENS = { headers: { origin: "http://web.e2e.test" } }

/** What the sign-up door answers. */
interface SignedIn {
    readonly accessToken: string
}

/** What the key door answers. */
interface MadeKey {
    readonly id: string
    readonly key: string
}

describe("what a test reads of the simulator after a change", () => {
    const world = useTestWorld({ apps: ["api"] })

    /** Signs up and makes an access key, as a person does once on the page "Connect AI". */
    const access = async (email: string) => {
        const { api, url } = world.apps.api
        const person = { email, password: "a-password-for-this-run" }
        const { body } = await api.post<SignedIn>("/auth/signup", person, FROM_SCREENS)
        const made = await api.as(body.accessToken).post<MadeKey>("/mcp-keys", { name: "end-to-end" }, FROM_SCREENS)
        return { url: url ?? "", key: made.body.key, id: made.body.id, token: body.accessToken }
    }

    it("reads an answer on Zalo, a post, a reply under it and the phone of a lead", async () => {
        const shop = await openSimShop(await access("fourth@e2e.test"), "Channels")

        await shop.act("zalo", "messages", { profileId: "p-an", kind: "text", text: "Is room 2 free?" })
        await answerOnZalo(shop, "Yes, it is.")
        const post = await postOnPage(shop, "Rooms this week.", "Two are left.")
        await shop.act("dynamics365", "web-lead", { profileId: "p-an", subject: "Trial drive" })

        const zalo = await shop.until("zalo", (now) => now.messages.length > 0)
        const meta = await shop.until("meta", (now) => now.replies.length > 0)
        const { leads } = await shop.read("dynamics365")

        expect(zalo.messages).toEqual([{ to: "p-an", text: "Yes, it is." }])
        expect(meta.posts).toEqual(["Rooms this week."])
        expect(meta.replies).toEqual([{ to: post, text: "Two are left." }])
        expect(leads.find(({ subject }) => subject === "Trial drive")?.phone).toMatch(/^0\d{9}$/u)
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["fourth@e2e.test"])).toHaveLength(1)
        await shop.close()
    })

    it("reads a confirmed booking and what the property wrote to the guest", async () => {
        const shop = await openSimShop(await access("fifth@e2e.test"), "Stays")
        const booked = async (vendor: string, input: object): Promise<string> => {
            await shop.act(vendor, "book", { profileId: "p-an", ...input })
            return (await shop.read(vendor)).bookings.at(-1)?.id ?? ""
        }
        const stay = await booked("booking", { daysAhead: 10, nights: 1 })
        const agoda = await booked("agoda", { nights: 1, adults: 2 })
        const trip = await booked("trip", { roomTypeCode: "DLX", nights: 2 })
        const expedia = await booked("expedia", { nights: 1, adults: 2 })

        await shop.act("booking", "answer-guest", { reservationId: stay, text: "See you soon." })
        await shop.act("agoda", "messages", { bookingId: agoda, text: "Welcome.", sender: "property" })
        await shop.act("expedia", "message", { reservationId: expedia, text: "Hello.", sender: "property" })
        await shop.act("agoda", "acknowledge", { bookingId: agoda })
        await shop.act("trip", "confirm", { reservationId: trip, confirmationNo: "H-1002" })
        await shop.act("expedia", "confirm", { reservationId: expedia })

        const [fromBooking, fromAgoda, fromTrip, fromExpedia] = await Promise.all(
            ["booking", "agoda", "trip", "expedia"].map((vendor) => shop.read(vendor)),
        )

        expect(fromBooking?.messages.at(-1)).toEqual({ to: stay, text: "See you soon." })
        expect(fromAgoda?.messages.at(-1)).toEqual({ to: agoda, text: "Welcome." })
        expect(fromExpedia?.messages.at(-1)).toEqual({ to: expedia, text: "Hello." })
        expect(fromAgoda?.bookings.at(-1)).toMatchObject({ id: agoda, acknowledged: true })
        expect(fromTrip?.bookings.at(-1)).toMatchObject({ id: trip, acknowledged: true, confirmationNo: "H-1002" })
        expect(fromExpedia?.bookings.at(-1)?.confirmationNo).not.toBe("")
        expect(await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["fifth@e2e.test"])).toHaveLength(1)
        await shop.close()
    })
})
