import { Test } from "@nestjs/testing"
import { leaf, node, otaDocument } from "./traveloka-node.policy"

const SUBJECT: unique symbol = Symbol("traveloka.node.policy")

/** The functions under test. */
interface Policy {
    readonly leaf: typeof leaf
    readonly node: typeof node
    readonly otaDocument: typeof otaDocument
}

/** The policy under test, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ leaf, node, otaDocument }) }],
    }).compile()
    return moduleRef.get<Policy>(SUBJECT)
}

describe("an OpenTravel document", () => {
    it("carries its attributes and its elements", async () => {
        const subject = await build()

        const document = subject.otaDocument("A", { Version: "1.0" }, [subject.node("B", {}, [subject.leaf("C", "x")])])

        expect(document).toContain('<A Version="1.0">')
        expect(document).toContain("<C>x</C>")
    })
})
