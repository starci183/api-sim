import { Test } from "@nestjs/testing"
import { lodgingDone, lodgingRead, type LodgingReader } from "./lodging-action.policy"

const SUBJECT: unique symbol = Symbol("lodging.action.policy")

/** A schema that asks for an `id`. */
const schema: LodgingReader<unknown> = {
    safeParse: (input) =>
        JSON.stringify(input) === "{}"
            ? { success: false, error: { issues: [{ path: ["id"] }] } }
            : { success: true, data: input },
}

/** The functions under test. */
interface Policy {
    readonly lodgingDone: typeof lodgingDone
    readonly lodgingRead: typeof lodgingRead
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ lodgingDone, lodgingRead }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("an action of a traveller", () => {
    it("reads its body or refuses it with the field at fault", async () => {
        const subject = await build()
        const refuse = jest.fn<never, [string]>()

        expect(subject.lodgingRead({ id: "a" }, schema, "x", refuse)).toEqual({ id: "a" })
        subject.lodgingRead({}, schema, "x", refuse)

        expect(refuse).toHaveBeenCalledWith('Send x. Check "id".')
    })

    it("counts only the webhooks that were queued", async () => {
        const subject = await build()

        expect(subject.lodgingDone(["a", null], 1)).toEqual({ deliveryIds: ["a"], result: 1 })
    })
})
