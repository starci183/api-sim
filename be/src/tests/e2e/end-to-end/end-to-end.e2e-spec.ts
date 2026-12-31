import { callDbFunction } from "@modules/platform/database"
import { useTestWorld } from "../../world/use-test-world"
import { answerOnPage, sendVoucher } from "../../../../../ext/docs/end-to-end/api-sim-app"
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

describe("an end-to-end test against the simulator", () => {
    const world = useTestWorld({ apps: ["api"] })

    /** Signs up and makes an access key, as a person does once on the page "Connect AI". */
    const access = async (email: string) => {
        const { api, url } = world.apps.api
        const person = { email, password: "a-password-for-this-run" }
        const { body } = await api.post<SignedIn>("/auth/signup", person, FROM_SCREENS)
        const made = await api.as(body.accessToken).post<MadeKey>("/mcp-keys", { name: "end-to-end" }, FROM_SCREENS)
        return { url: url ?? "", key: made.body.key, id: made.body.id, token: body.accessToken }
    }

    it("gives two tests a shop each: a customer is played, the app answers, and neither sees the other", async () => {
        const sim = await access("first@e2e.test")
        const [mine, other] = [await openSimShop(sim, "Mine"), await openSimShop(sim, "Other")]

        await mine.act("meta", "messages", { profileId: "p-an", platform: "messenger", text: "Is room 2 free?" })
        const before = await mine.read("meta")
        await answerOnPage(mine, "Yes, it is.")
        const after = await mine.until("meta", (now) => now.messages.length > 0)
        const elsewhere = await other.read("meta")
        await mine.close()
        const gone = world.apps.api.api.as(sim.token).get(`/_sim/state/meta?shop=${mine.id}`)

        expect(before.messages).toEqual([])
        expect(after.messages).toEqual([{ to: "p-an", text: "Yes, it is." }])
        expect(elsewhere.messages).toEqual([])
        expect((await gone).status).toBeGreaterThanOrEqual(400)
        await other.close()
    })

    it("reads what each vendor holds after a customer or the app has acted", async () => {
        const shop = await openSimShop(await access("second@e2e.test"), "Readings")

        await shop.act("sepay", "transfers", { amount: 150_000, content: "DH1003" })
        await sendVoucher(shop, "v-1", 150_000)
        await shop.act("booking", "book", { profileId: "p-an", daysAhead: 10, nights: 1 })
        await shop.act("agoda", "book", { profileId: "p-an", nights: 1, adults: 2 })
        await shop.act("trip", "book", { profileId: "p-an", roomTypeCode: "DLX", nights: 2 })
        await shop.act("traveloka", "book", { profileId: "p-an", roomTypeCode: "501", nights: 2 })
        await shop.act("expedia", "book", { profileId: "p-an", nights: 1, adults: 2 })
        await shop.act("dynamics365", "web-lead", { profileId: "p-an", subject: "Trial drive" })

        const sepay = await shop.until("sepay", (now) => now.transfers.some(({ content }) => content === "DH1003"))
        const misa = await shop.until("misa", (now) => now.vouchers.length > 0)
        const dynamics = await shop.read("dynamics365")
        const booked = await Promise.all(["booking", "agoda", "trip", "traveloka", "expedia"].map((v) => shop.read(v)))

        expect(sepay.transfers.at(-1)).toEqual({ amount: 150_000, content: "DH1003" })
        expect(misa.vouchers).toEqual([{ number: "v-1", type: 13, amount: 150_000, status: 0 }])
        expect(dynamics.leads).toContainEqual(expect.objectContaining({ subject: "Trial drive" }))
        for (const { bookings } of booked) {
            expect(bookings.at(-1)).toMatchObject({ acknowledged: false, confirmationNo: "" })
            expect(bookings.at(-1)?.id).not.toBe("")
        }
        await shop.close()
    })

    it("fails a wait with what the vendor held instead, and refuses a key that was revoked", async () => {
        const sim = await access("third@e2e.test")
        const shop = await openSimShop(sim, "Waiting")

        const late = shop.until("misa", (now) => now.vouchers.length > 0, 1)
        await expect(late).rejects.toThrow(/Not true after 1 s\. The vendor holds: .*"vouchers":\[\]/u)
        await world.apps.api.api.as(sim.token).delete(`/mcp-keys/${sim.id}`, FROM_SCREENS)

        await expect(shop.read("misa")).rejects.toThrow("answered 401")
        const owners = await callDbFunction(world.db.core, "public.be_auth_user_by_email", ["third@e2e.test"])
        expect(owners).toHaveLength(1)
    })
})
