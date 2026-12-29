import { Test } from "@nestjs/testing"
import { childOf, childrenOf, pathOf, xmlText } from "./xml-find.policy"
import { readXml } from "./xml-read.policy"
import type { XmlElement } from "./xml.contracts"

const SUBJECT: unique symbol = Symbol("xml-find.policy")
const DOCUMENT = '<s:Envelope><s:Body><Id n="1">7</Id><Id n="2">8</Id></s:Body></s:Envelope>'

const build = async (): Promise<XmlElement | undefined> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => readXml(Buffer.from(DOCUMENT)) }],
    }).compile()
    const read = moduleRef.get<ReturnType<typeof readXml>>(SUBJECT)
    return read.ok ? read.root : undefined
}

describe("finding in a document", () => {
    it("finds by the local name, whatever the prefix", async () => {
        const root = await build()

        expect(xmlText(root, "Body", "Id")).toBe("7")
        expect(childrenOf(childOf(root, "soap:Body"), "Id").map(({ attributes }) => attributes.n)).toEqual(["1", "2"])
    })

    it("answers nothing for a missing link", async () => {
        const root = await build()

        expect(pathOf(root, "Head", "Id")).toBeUndefined()
        expect(xmlText(undefined, "Id")).toBe("")
        expect(childrenOf(undefined, "Id")).toEqual([])
    })
})
