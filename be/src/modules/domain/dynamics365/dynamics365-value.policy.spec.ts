import { Test } from "@nestjs/testing"
import { DYNAMICS_TABLES } from "./dynamics365-table.policy"
import { guidOf, typeOf, namesOf } from "./dynamics365-value.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.value.policy")

/** What the testing module hands out. */
interface Subject {
    readonly guidOf: typeof guidOf
    readonly typeOf: typeof typeOf
    readonly namesOf: typeof namesOf
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { guidOf, typeOf, namesOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the values of a record", () => {
    it("writes hex as a GUID and knows the type of a column", async () => {
        const subject = await build()

        expect(subject.guidOf("0123456789abcdef0123456789abcdef")).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
        )
        expect(subject.typeOf(DYNAMICS_TABLES.account, "name")).toBe("text")
        expect(subject.typeOf(DYNAMICS_TABLES.account, "nothing")).toBeNull()
        expect(subject.namesOf(DYNAMICS_TABLES.account)).toContain("name")
    })
})
