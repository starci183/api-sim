import { Test } from "@nestjs/testing"
import { tripEncrypted, tripGuestSecrets } from "./trip-guest.policy"

const ENCRYPT: unique symbol = Symbol("trip.guest.policy.encrypt")
const SECRETS: unique symbol = Symbol("trip.guest.policy.secrets")

/** The two parts of the policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: ENCRYPT, useFactory: () => tripEncrypted },
            { provide: SECRETS, useFactory: () => tripGuestSecrets },
        ],
    }).compile()
    return {
        encrypted: moduleRef.get<typeof tripEncrypted>(ENCRYPT),
        secretsIn: moduleRef.get<typeof tripGuestSecrets>(SECRETS),
    }
}

describe("the guest fields of a Trip.com booking", () => {
    it("are encrypted by the documented recipe: our own check value", async () => {
        const subject = await build()

        expect(subject.encrypted("0901234567", "demo-user")).toBe("a86lR7Yd9w7y2CccZtOzlQ==")
    })

    it("are named for masking, plain or encrypted, in plain or escaped JSON", async () => {
        const subject = await build()
        const body = JSON.stringify({ guestPhone: "a86lR7Yd9w7y2CccZtOzlQ==", guestEmail: "an@example.test" })

        const values = ["a86lR7Yd9w7y2CccZtOzlQ==", "an@example.test"]

        expect(subject.secretsIn(body)).toEqual(values)
        expect(subject.secretsIn(JSON.stringify(body))).toEqual(values)
        expect(subject.secretsIn('{"guestContact":"An"}')).toEqual([])
    })
})
