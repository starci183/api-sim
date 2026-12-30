import { Test } from "@nestjs/testing"
import { readXml } from "./xml-read.policy"
import type { XmlElement, XmlLimits, XmlRefusal } from "./xml.contracts"

const SUBJECT: unique symbol = Symbol("xml-read.policy")

const build = async (): Promise<typeof readXml> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => readXml }],
    }).compile()
    return moduleRef.get<typeof readXml>(SUBJECT)
}

const rootOf = async (document: string): Promise<XmlElement | null> => {
    const read = (await build())(Buffer.from(document))
    return read.ok ? read.root : null
}

const reasonOf = async (document: string, limits?: XmlLimits): Promise<XmlRefusal | null> => {
    const read = (await build())(Buffer.from(document), limits)
    return read.ok ? null : read.reason
}

describe("readXml", () => {
    it("reads elements, attributes, text and references, and leaves the layout out", async () => {
        const root = await rootOf(
            '\uFEFF<?xml version="1.0"?>\n<!-- a note -->\n<a x="1 &amp; 2" y=\'&#x41;&#66;\'>\n  <b>An &lt;Tran&gt;</b>\n  <b><![CDATA[<raw> & more]]></b>\n  <c/>\n</a>\n',
        )

        expect(root).toEqual({
            name: "a",
            attributes: { x: "1 & 2", y: "AB" },
            text: "",
            children: [
                { name: "b", attributes: {}, text: "An <Tran>", children: [] },
                { name: "b", attributes: {}, text: "<raw> & more", children: [] },
                { name: "c", attributes: {}, text: "", children: [] },
            ],
        })
    })

    it("reads the bytes as UTF-8 and keeps the blanks of a text", async () => {
        const accented = String.fromCodePoint(0x110, 0xe0)

        expect((await rootOf(`<a> ${accented} </a>`))?.text).toBe(` ${accented} `)
    })

    it.each([
        '<!DOCTYPE a [<!ENTITY x SYSTEM "file:///etc/passwd">]><a>&x;</a>',
        '<!DOCTYPE a SYSTEM "http://example.test/a.dtd"><a/>',
        "<a><!ENTITY x 'y'></a>",
    ])("refuses a declaration of its own: %s", async (document) => {
        expect(await reasonOf(document)).toBe("doctype")
    })

    it.each([
        "",
        "plain words",
        "<a>",
        "<a></b>",
        "<a/><b/>",
        "<a/>tail",
        "</a>",
        "<a x=1/>",
        '<a x="1" x="2"/>',
        "<a>&unknown;</a>",
        "<a>x & y</a>",
        "<a>&#1114112;</a>",
        '<a x="&nbsp;"/>',
        "<a><!-- never ends</a>",
        "<![CDATA[x]]><a/>",
    ])("refuses what is not well-formed: %s", async (document) => {
        expect(await reasonOf(document)).toBe("malformed")
    })

    it("bounds the bytes, the depth and the number of elements", async () => {
        expect(await reasonOf("<a>123456</a>", { maxBytes: 12 })).toBe("too-large")
        expect(await reasonOf("<a><b><c/></b></a>", { maxDepth: 2 })).toBe("too-deep")
        expect(await reasonOf("<a><b/><b/></a>", { maxElements: 2 })).toBe("too-many")
        expect(await reasonOf("<a>".repeat(100_000))).toBe("too-deep")
    })

    it("takes an attribute named like a property of every object as a plain one", async () => {
        const root = await rootOf('<a __proto__="1" constructor="2"/>')

        expect(Object.entries(root?.attributes ?? {})).toEqual([
            ["__proto__", "1"],
            ["constructor", "2"],
        ])
    })
})
