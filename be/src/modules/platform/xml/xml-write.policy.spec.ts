import { Test } from "@nestjs/testing"
import { readXml } from "./xml-read.policy"
import { writeXml } from "./xml-write.policy"

const SUBJECT: unique symbol = Symbol("xml-write.policy")

const build = async (): Promise<typeof writeXml> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => writeXml }],
    }).compile()
    return moduleRef.get<typeof writeXml>(SUBJECT)
}

describe("writeXml", () => {
    it("writes the declaration, the order given and nothing for a missing part", async () => {
        const written = (await build())({
            name: "a",
            attributes: { one: 1, none: undefined, yes: true },
            children: [{ name: "b", text: 0 }, undefined, { name: "c" }],
        })

        expect(written).toBe(
            '<?xml version="1.0" encoding="UTF-8"?>\n<a one="1" yes="true">\n  <b>0</b>\n  <c/>\n</a>\n',
        )
    })

    it("escapes every value so that the reader gets it back, and drops what XML cannot hold", async () => {
        const value = `An "&" <Tran> ]]>\n\ttab ${String.fromCodePoint(0x1f600)}`
        const dropped = String.fromCodePoint(0, 0x1f, 0xd800, 0xfffe)

        const written = (await build())({ name: "a", attributes: { x: value }, text: `${value}${dropped}` })
        const read = readXml(Buffer.from(written))

        expect(read.ok && [read.root.attributes.x, read.root.text]).toEqual([value, value])
    })
})
