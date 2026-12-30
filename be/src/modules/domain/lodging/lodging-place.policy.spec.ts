import { Test } from "@nestjs/testing"
import { lodgingDress } from "./lodging-place.policy"

const SUBJECT: unique symbol = Symbol("lodging.place.policy")

const BLANK = { propertyName: "", propertyId: "", propertyLogo: null, propertyAddress: "" }

describe("the property of a shop's account", () => {
    it("takes the name, id, photo and address of the account", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => lodgingDress }],
        }).compile()
        const dress = moduleRef.get<typeof lodgingDress>(SUBJECT)
        const property = { ...BLANK }

        dress(property, { name: "Hotel", logo: "l", address: "1 Road", fields: { propertyId: "7" } })

        expect(property).toEqual({
            propertyName: "Hotel",
            propertyId: "7",
            propertyLogo: "l",
            propertyAddress: "1 Road",
        })
    })

    it("is blank without an account", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => lodgingDress }],
        }).compile()
        const property = { ...BLANK, propertyName: "old" }

        moduleRef.get<typeof lodgingDress>(SUBJECT)(property, null)

        expect(property).toEqual(BLANK)
    })
})
