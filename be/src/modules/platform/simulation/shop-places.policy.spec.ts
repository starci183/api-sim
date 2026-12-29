import { Test } from "@nestjs/testing"
import { SAMPLE_ACCOUNT, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { SimulationError } from "./errors/simulation.error"
import type { ShopVendorAccountInputs } from "./shop-input.contracts"
import { newShop } from "./shop-input.policy"
import { sharedPlaceSentence, withPlaces, withPlacesInput } from "./shop-places.policy"
import { SAMPLE_SHOP } from "./shop.policy"

const SUBJECT: unique symbol = Symbol("simulation.shop-places.policy")

/** The functions under test. */
interface Subject {
    readonly withPlaces: typeof withPlaces
    readonly withPlacesInput: typeof withPlacesInput
    readonly sharedPlaceSentence: typeof sharedPlaceSentence
}

const NO_PICTURES = new Map<string, string>()

const VENDORS = [simulationVendor({ account: SAMPLE_ACCOUNT }), simulationVendor({ id: "plain" })]

const SECOND = newShop("second", { name: "Second" }, NO_PICTURES)

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { withPlaces, withPlacesInput, sharedPlaceSentence } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the account of a shop at a vendor that declares one", () => {
    it("starts with the vendor's sample at the built-in shop, and at no vendor that declares none", async () => {
        const subject = await build()

        const { places } = subject.withPlaces(VENDORS, SAMPLE_SHOP)

        expect(Object.keys(places)).toEqual(["sample"])
        expect(places.sample).toMatchObject({
            name: SAMPLE_SHOP.name,
            address: "1 Sample Street",
            fields: { propertyId: "100001", code: "sample-code" },
        })
    })

    it("gets values of its own at another shop, the same ones each time, and nothing of the sample", async () => {
        const subject = await build()

        const { places } = subject.withPlaces(VENDORS, SECOND)

        expect(places.sample).toMatchObject({ name: "Second", address: "", fields: { code: "code-second" } })
        expect(places.sample?.fields.propertyId).toMatch(/^2\d{5}$/)
        expect(subject.withPlaces(VENDORS, SECOND).places).toEqual(places)
    })

    it("keeps what it has and adds a field the vendor asks for since", async () => {
        const subject = await build()
        const place = { ...SECOND.accounts.zalo, name: "Own name", fields: { propertyId: "777777" } }

        const { places } = subject.withPlaces(VENDORS, { ...SECOND, places: { sample: place } })

        expect(places.sample).toMatchObject({
            name: "Own name",
            fields: { propertyId: "777777", code: "code-second" },
        })
    })
})

describe("what somebody gives of a shop's account", () => {
    it("changes at its vendor alone, and only what is given", async () => {
        const subject = await build()
        const input = { sample: { name: "Hotel name", fields: { propertyId: " 333333 " } } }

        const changed = subject.withPlacesInput(VENDORS, SECOND, input, NO_PICTURES)

        expect(changed.places.sample).toMatchObject({
            name: "Hotel name",
            fields: { propertyId: "333333", code: "code-second" },
        })
        expect(changed.accounts).toEqual(SECOND.accounts)
        expect(changed.name).toBe("Second")
    })

    it("is taken from the maps of a request body as from plain objects", async () => {
        const subject = await build()
        const fields = new Map([["propertyId", "444444"]])

        const { places } = subject.withPlacesInput(VENDORS, SECOND, new Map([["sample", { fields }]]), NO_PICTURES)

        expect(places.sample).toMatchObject({ name: "Second", fields: { propertyId: "444444", code: "code-second" } })
    })

    it.each<[ShopVendorAccountInputs, string]>([
        [{ nobody: { name: "X" } }, "places.nobody: no vendor keeps an account under this name."],
        [{ plain: { name: "X" } }, "places.plain: no vendor keeps an account under this name."],
        [{ sample: { followers: 3 } }, "places.sample.followers: Sample does not show this of a shop."],
        [{ sample: { fields: { other: "1" } } }, "places.sample.fields.other: there is no such field."],
        [
            { sample: { fields: { propertyId: "12" } } },
            "places.sample.fields.propertyId: The property id must have 6 digits.",
        ],
        [{ sample: { name: "" } }, "The name must have 1 to 60 characters."],
    ])("refuses %j and says where", async (input, message) => {
        const subject = await build()

        const change = () => subject.withPlacesInput(VENDORS, SECOND, input, NO_PICTURES)

        const refusal: unknown = expect.objectContaining({ params: { message } })
        expect(change).toThrow(SimulationError)
        await expect(new Promise((done) => done(change()))).rejects.toEqual(refusal)
    })

    it("cannot hold what the vendor knows another shop by, but may share the rest", async () => {
        const subject = await build()
        const first = subject.withPlaces(VENDORS, SAMPLE_SHOP)
        const at = (fields: Readonly<Record<string, string>>) =>
            subject.withPlacesInput(VENDORS, SECOND, { sample: { fields } }, NO_PICTURES)

        expect(subject.sharedPlaceSentence(VENDORS, at({ propertyId: "100001" }), [first])).toBe(
            'Another shop already has this "propertyId" at Sample. Each shop needs its own.',
        )
        expect(subject.sharedPlaceSentence(VENDORS, at({ code: "sample-code" }), [first])).toBeNull()
    })
})
