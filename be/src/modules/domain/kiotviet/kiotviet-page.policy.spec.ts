import { Test } from "@nestjs/testing"
import { listOf, pageOf } from "./kiotviet-page.policy"

/** The two readers of a list query. */
interface Paging {
    readonly listOf: typeof listOf
    readonly pageOf: typeof pageOf
}

const SUBJECT: unique symbol = Symbol("kiotviet.page.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { listOf, pageOf } }],
    }).compile()
    return moduleRef.get<Paging>(SUBJECT)
}

const rows = [
    { id: 2, modifiedDate: "2026-01-02T00:00:00Z" },
    { id: 3, modifiedDate: "2026-01-03T00:00:00Z" },
    { id: 1, modifiedDate: "2026-01-01T00:00:00Z" },
]

describe("pageOf", () => {
    it("cuts the page from currentItem, 20 rows by default and 100 at most", async () => {
        const { pageOf } = await build()

        expect(pageOf(rows, new URLSearchParams()).pageSize).toBe(20)
        expect(pageOf(rows, new URLSearchParams("pageSize=500")).pageSize).toBe(100)
        expect(pageOf(rows, new URLSearchParams("currentItem=1&pageSize=1"))).toEqual({
            total: 3,
            pageSize: 1,
            data: [rows[1]],
        })
    })

    it("orders by a field in the direction asked and keeps what changed since a time", async () => {
        const { pageOf } = await build()
        const ids = (query: string) => pageOf(rows, new URLSearchParams(query)).data.map((row) => row.id)

        expect(ids("orderBy=id")).toEqual([1, 2, 3])
        expect(ids("orderBy=id&orderDirection=Desc")).toEqual([3, 2, 1])
        expect(ids("lastModifiedFrom=2026-01-02T00:00:00Z")).toEqual([2, 3])
    })
})

describe("listOf", () => {
    it("reads an array however the query writes it", async () => {
        const { listOf } = await build()
        const read = (query: string) => listOf(new URLSearchParams(query), "status")

        expect([read("status=0&status=1"), read("status=[0,1]"), read("status[]=0&status[]=1"), read("")]).toEqual([
            ["0", "1"],
            ["0", "1"],
            ["0", "1"],
            [],
        ])
    })
})
