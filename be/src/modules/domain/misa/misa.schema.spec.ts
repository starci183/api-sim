import { Test } from "@nestjs/testing"
import { misaDictionarySchema, misaPageSchema, misaStatusSchema } from "./misa.schema"

const SUBJECT: unique symbol = Symbol("misa.schema")

/** The schemas under test. */
interface Subject {
    readonly misaDictionarySchema: typeof misaDictionarySchema
    readonly misaPageSchema: typeof misaPageSchema
    readonly misaStatusSchema: typeof misaStatusSchema
}

/** The schemas, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => ({ misaDictionarySchema, misaPageSchema, misaStatusSchema }) },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the bodies of MISA calls", () => {
    it("takes at most fifty ids in a status call", async () => {
        const subject = await build()
        const ids = (count: number) => ({ org_refid: Array.from({ length: count }, (_, index) => `r-${index}`) })

        expect(subject.misaStatusSchema.safeParse(ids(50)).success).toBe(true)
        expect(subject.misaStatusSchema.safeParse(ids(51)).success).toBe(false)
    })

    it("pages from the start unless asked", async () => {
        const subject = await build()
        expect(subject.misaDictionarySchema.parse({ data_type: 1 })).toMatchObject({ skip: 0, take: 1000 })
        expect(subject.misaPageSchema.parse({})).toMatchObject({ skip: 0, take: 100 })
    })
})
