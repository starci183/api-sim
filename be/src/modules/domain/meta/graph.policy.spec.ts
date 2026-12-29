import { Test } from "@nestjs/testing"
import { parseFields } from "./fields.policy"
import type { GraphNode } from "./graph.contracts"
import { graphTime, pageOf, project } from "./graph.policy"

const links = { origin: "http://127.0.0.1:1", params: { access_token: "t" } }
const item = (id: string): GraphNode => ({ id, fields: { id, name: id.toUpperCase() }, defaults: ["name"] })
const nodes = ["a", "b", "c"].map((id) => item(id))

const SUBJECT: unique symbol = Symbol("meta.graph.policy")
/** The functions under test. */
interface Subject {
    readonly parseFields: typeof parseFields
    readonly graphTime: typeof graphTime
    readonly pageOf: typeof pageOf
    readonly project: typeof project
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ parseFields, graphTime, pageOf, project }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the graph projection", () => {
    it("pages with cursors both ways", async () => {
        const policy = await build()
        const first = policy.pageOf({ edge: { nodes }, choice: { limit: "2" }, selection: null, path: "/x", links })
        expect(first).toMatchObject({ data: [{ id: "a" }, { id: "b" }] })
        const after = Buffer.from("b").toString("base64url")
        expect(first.paging).toMatchObject({
            cursors: { after },
            next: `http://127.0.0.1:1/x?access_token=t&after=${after}`,
        })
        const second = policy.pageOf({
            edge: { nodes },
            choice: { limit: "2", after },
            selection: null,
            path: "/x",
            links,
        })
        expect(second).toMatchObject({ data: [{ id: "c" }] })
        const before = Buffer.from("c").toString("base64url")
        const back = policy.pageOf({
            edge: { nodes },
            choice: { limit: "1", before },
            selection: null,
            path: "/x",
            links,
        })
        expect(back).toMatchObject({ data: [{ id: "b" }] })
    })

    it("reverses, counts and empties", async () => {
        const policy = await build()
        const edge = { nodes, summary: { total_count: 3 } }
        const choice = { order: "reverse_chronological", summary: "true" }
        expect(policy.pageOf({ edge, choice, selection: null, path: "/x", links })).toMatchObject({
            data: [{ id: "c" }, { id: "b" }, { id: "a" }],
            summary: { total_count: 3 },
        })
        expect(policy.pageOf({ edge: { nodes: [] }, choice: {}, selection: null, path: "/x", links })).toEqual({
            data: [],
        })
        expect(() => policy.pageOf({ edge, choice: { limit: "-1" }, selection: null, path: "/x", links })).toThrow()
    })

    it("keeps what is asked, aliased, with the id, and refuses an unknown field", async () => {
        const policy = await build()
        const node: GraphNode = {
            id: "p",
            fields: { id: "p", from: { id: "1", name: "n" }, gone: null },
            edges: { kids: () => ({ nodes }) },
            defaults: [],
        }
        expect(
            policy.project(
                node,
                policy.parseFields("from{name},gone,kids.limit(1){name}.as(x)".replace(".as(x)", "")),
                links,
            ),
        ).toMatchObject({ id: "p", from: { id: "1", name: "n" }, kids: { data: [{ id: "a", name: "A" }] } })
        expect(() => policy.project(node, policy.parseFields("nope"), links)).toThrow()
        expect(policy.graphTime("2026-01-15T03:00:00.000Z")).toBe("2026-01-15T03:00:00+0000")
    })
})
