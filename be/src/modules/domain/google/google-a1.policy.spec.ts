import { Test } from "@nestjs/testing"
import type { GoogleSheetTab, GoogleSpreadsheet } from "./google.contracts"
import { columnName, csvOf, rangeOf, rangeText, valuesOf, writeCell } from "./google-a1.policy"

const SUBJECT: unique symbol = Symbol("google.a1.policy")

/** The functions under test. */
interface Subject {
    readonly columnName: typeof columnName
    readonly csvOf: typeof csvOf
    readonly rangeOf: typeof rangeOf
    readonly rangeText: typeof rangeText
    readonly valuesOf: typeof valuesOf
    readonly writeCell: typeof writeCell
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { columnName, csvOf, rangeOf, rangeText, valuesOf, writeCell } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

/** A spreadsheet with a plain tab and one whose name needs quotes. */
const sheetOf = (): GoogleSpreadsheet => ({
    id: "s-1",
    tabs: [
        { title: "Sheet1", rows: [], appRows: [] },
        { title: "It's two", rows: [], appRows: [] },
    ],
})

describe("the A1 ranges of a spreadsheet", () => {
    it("names columns as letters, past Z and past ZZ", async () => {
        const subject = await build()
        expect([0, 25, 26, 51, 52, 701, 702].map((column) => subject.columnName(column))).toEqual([
            "A",
            "Z",
            "AA",
            "AZ",
            "BA",
            "ZZ",
            "AAA",
        ])
    })

    it("reads a block, a cell, whole columns and rows, and a bare tab name", async () => {
        const subject = await build()
        const sheet = sheetOf()
        const [first, second] = sheet.tabs
        expect(subject.rangeOf(sheet, "'It''s two'!b2:C3")).toEqual({
            tab: second,
            top: 1,
            left: 1,
            bottom: 2,
            right: 2,
        })
        expect(subject.rangeOf(sheet, "Sheet1!AA10")).toEqual({ tab: first, top: 9, left: 26, bottom: 9, right: 26 })
        expect(subject.rangeOf(sheet, "A:B")).toEqual({ tab: first, top: 0, left: 0, bottom: null, right: 1 })
        expect(subject.rangeOf(sheet, "2:3")).toEqual({ tab: first, top: 1, left: 0, bottom: 2, right: null })
        expect(subject.rangeOf(sheet, "A5:A")).toEqual({ tab: first, top: 4, left: 0, bottom: null, right: 0 })
        expect(subject.rangeOf(sheet, "It's two")).toEqual({ tab: second, top: 0, left: 0, bottom: null, right: null })
    })

    it("answers null for a range it cannot parse", async () => {
        const subject = await build()
        const bad = ["Nothing", "Sheet9", "Missing!A1", "A", "7", "A0", "A1:B0", "A1:", ":", "Sheet1!", "A1:B2:C3", ""]
        expect(bad.map((text) => subject.rangeOf(sheetOf(), text))).toEqual(bad.map(() => null))
        expect(subject.rangeOf({ id: "s-empty", tabs: [] }, "A1")).toBeNull()
    })

    it("writes the range text with the tab quoted only when it needs it", async () => {
        const subject = await build()
        const [first, second] = sheetOf().tabs
        expect(first && subject.rangeText(first, [0, 0], [1, 27])).toBe("Sheet1!A1:AB2")
        expect(second && subject.rangeText(second, [2, 1], [2, 1])).toBe("'It''s two'!B3:B3")
    })

    it("leaves out the empty cells and rows at the end, and keeps the gaps before them", async () => {
        const subject = await build()
        const tab: GoogleSheetTab = { title: "T", rows: [["a", "", "c", ""], [], ["", "e"], [""]], appRows: [] }
        const all = { tab, top: 0, left: 0, bottom: null, right: null }
        expect(subject.valuesOf(all)).toEqual([["a", "", "c"], [], ["", "e"]])
        expect(subject.valuesOf({ ...all, top: 1, left: 1, bottom: 1 })).toEqual([])
        expect(subject.valuesOf({ ...all, left: 1, right: 1 })).toEqual([[], [], ["e"]])
    })

    it("writes a cell and fills the gap before it with empty ones", async () => {
        const subject = await build()
        const tab: GoogleSheetTab = { title: "T", rows: [["a"]], appRows: [] }
        subject.writeCell(tab, 2, 1, "x")
        subject.writeCell(tab, 0, 0, "b")
        expect(tab.rows).toEqual([["b"], [], ["", "x"]])
    })

    it("quotes delimited text as CSV does", async () => {
        const subject = await build()
        const rows = [
            ["plain", "a,b", 'say "hi"'],
            ["two\nlines", "t\tab", ""],
        ]
        expect(subject.csvOf(rows, ",")).toBe('plain,"a,b","say ""hi"""\r\n"two\nlines","t\tab",')
        expect(subject.csvOf([["a", "b"]], "\t")).toBe("a\tb")
    })
})
