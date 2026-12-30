import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { DYNAMICS365_MESSAGES } from "./messages/dynamics365.messages"
import { DYNAMICS365_VENDOR } from "./dynamics365-vendor.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.vendor.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => DYNAMICS365_VENDOR },
            ...simulationProviders(DYNAMICS365_VENDOR),
        ],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof DYNAMICS365_VENDOR>(SUBJECT))
}

const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const rows = (value: unknown): Array<unknown> => {
    const list = at(value, "value")
    return Array.isArray(list) ? list : []
}

const API = "/api/data/v9.2"

const word = (key: string): string => DYNAMICS365_MESSAGES.vi[`seed.${key}`] ?? ""

const token = (sim: SimulationHarness, form: Record<string, string> = {}) =>
    sim.call("POST", `/${sim.settings.values.tenantId ?? ""}/oauth2/v2.0/token`, {
        form: {
            grant_type: "client_credentials",
            client_id: sim.settings.values.clientId ?? "",
            client_secret: sim.settings.values.clientSecret ?? "",
            scope: "https://demo.crm.dynamics.com/.default",
            ...form,
        },
    })

const connected = async (sim: SimulationHarness) => {
    const answer = await token(sim)
    const auth = { authorization: `Bearer ${String(at(answer.json, "access_token"))}` }
    const get = (path: string, headers: Record<string, string> = {}) =>
        sim.call("GET", `${API}/${path}`, { headers: { ...auth, ...headers } })
    return { answer, auth, get }
}

const harness: Array<SimulationHarness> = []

const started = async () => {
    const sim = await build()
    harness.push(sim)
    return sim
}

afterEach(async () => {
    await Promise.all(harness.splice(0).map((sim) => sim.close()))
})

const actOn = async (sim: SimulationHarness, table: string, title: string) => {
    const { get } = await connected(sim)
    const list = await get(table)
    return rows(list.json).find((row) => JSON.stringify(row).includes(title))
}

afterEach(stopSimulations)

describe("the token door", () => {
    it("gives a bearer for one hour and refuses wrong credentials in the identity platform's shape", async () => {
        const sim = await started()

        const good = await token(sim)

        expect([good.status, at(good.json, "token_type"), at(good.json, "expires_in")]).toEqual([200, "Bearer", 3599])
        const wrong = await token(sim, { client_secret: "nope" })
        expect([wrong.status, at(wrong.json, "error")]).toEqual([401, "invalid_client"])
        const scope = await token(sim, { scope: "User.Read" })
        expect([scope.status, at(scope.json, "error"), at(scope.json, "error_codes", 0)]).toEqual([
            400,
            "invalid_scope",
            70011,
        ])
        expect((await token(sim, { grant_type: "password" })).status).toBe(400)
        expect((await sim.call("POST", "/other/oauth2/v2.0/token", { form: {} })).status).toBe(400)
    })

    it("lets no call in without a living token", async () => {
        const sim = await started()
        const { get } = await connected(sim)
        expect((await get("WhoAmI")).status).toBe(200)

        await sim.forward(3_600_000)

        expect((await get("WhoAmI")).status).toBe(401)
        expect((await sim.call("GET", `${API}/WhoAmI`)).status).toBe(401)
    })
})

describe("reading", () => {
    it("filters, orders, counts, expands and annotates", async () => {
        const sim = await started()
        const { get } = await connected(sim)

        const found = await get(
            "opportunities?$select=name,_customerid_value&$filter=statecode eq 0&$orderby=estimatedvalue desc&$count=true&$expand=customerid_account($select=name)",
            { prefer: 'odata.include-annotations="*"' },
        )

        expect(found.status).toBe(200)
        expect(found.headers["odata-version"]).toBe("4.0")
        expect(at(found.json, "@odata.count")).toBe(2)
        const first = at(found.json, "value", 0)
        expect(at(first, "name")).toBe(word("dealCups"))
        expect(at(first, "customerid_account", "name")).toBe(word("accountRiver"))
        expect(at(first, "_customerid_value@OData.Community.Display.V1.FormattedValue")).toBe(word("accountRiver"))
        expect(at(first, "_customerid_value@Microsoft.Dynamics.CRM.lookuplogicalname")).toBe("account")
        expect(at(first, "@odata.etag")).toMatch(/^W\/"\d+"$/)
        expect(Object.keys(isRecord(first) ? first : {})).toContain("opportunityid")
    })

    it("pages with a next link that the app follows unchanged", async () => {
        const sim = await started()
        const { get } = await connected(sim)

        const first = await get("contacts?$select=lastname&$orderby=lastname", { prefer: "odata.maxpagesize=1" })
        const next = String(at(first.json, "@odata.nextLink"))
        const second = await get(next.slice(next.indexOf("contacts")), { prefer: "odata.maxpagesize=1" })

        expect(first.headers["preference-applied"]).toBe("odata.maxpagesize=1")
        expect(next.startsWith(`${sim.origin}${API}/contacts?`)).toBe(true)
        expect([at(first.json, "value", 0, "lastname"), at(second.json, "value", 0, "lastname")]).toEqual([
            word("familyLam"),
            word("familyTran"),
        ])
        expect(at(second.json, "@odata.nextLink")).toBeUndefined()
        expect((await get("contacts?$skiptoken=nonsense")).status).toBe(400)
    })
})

describe("refusing a read", () => {
    it("counts as text and keeps $top without a next link", async () => {
        const sim = await started()
        const { get } = await connected(sim)

        expect((await get("leads/$count")).text).toBe("2")
        const top = await get("leads?$top=1")
        expect(rows(top.json)).toHaveLength(1)
        expect(at(top.json, "@odata.nextLink")).toBeUndefined()
    })

    it.each([
        ["leads?$skip=1", 400],
        ["leads?$search=x", 400],
        ["leads?$Filter=statecode eq 0", 400],
        ["leads?$top=0", 400],
        ["leads?$expand=ownerid($count=true)", 400],
        ["leads?$apply=groupby((statecode))", 501],
        ["leads?fetchXml=%3Cfetch%3E", 501],
        ["leads?$expand=Lead_Tasks", 501],
        ["leads?$expand=parentaccountid($expand=primarycontactid)", 501],
        ["tasks", 501],
        ["$metadata", 501],
        ["leads(subject='x')", 501],
        ["leads(00000000-0000-4000-a000-000000000001)", 404],
    ])("refuses %s with %i and no rows", async (path, status) => {
        const sim = await started()
        const { get } = await connected(sim)

        const answer = await get(path)

        expect(answer.status).toBe(status)
        expect(at(answer.json, "error", "message")).toMatch(/\S/)
    })
})

describe("writing", () => {
    it("creates, changes under its etag and deletes a contact, telling the app of each", async () => {
        const sim = await started()
        const { auth, get } = await connected(sim)
        const accountId = String(at((await get("accounts?$orderby=name")).json, "value", 0, "accountid"))

        const made = await sim.call("POST", `${API}/contacts`, {
            headers: auth,
            json: {
                firstname: "Ann",
                lastname: "Lane",
                "parentcustomerid_account@odata.bind": `accounts(${accountId})`,
            },
        })
        const address = made.headers["odata-entityid"] ?? ""
        const path = address.slice(address.indexOf("contacts"))

        expect([made.status, address.startsWith(sim.origin)]).toEqual([204, true])
        const read = await get(path)
        expect([at(read.json, "fullname"), at(read.json, "_parentcustomerid_value")]).toEqual(["Ann Lane", accountId])
        const etag = String(at(read.json, "@odata.etag"))
        expect((await get(path, { "if-none-match": etag })).status).toBe(304)

        const changed = await sim.call("PATCH", `${API}/${path}`, {
            headers: { ...auth, "if-match": etag, prefer: "return=representation" },
            json: { jobtitle: "Owner" },
        })
        expect([changed.status, at(changed.json, "jobtitle")]).toEqual([200, "Owner"])
        const staleWrite = await sim.call("PATCH", `${API}/${path}`, {
            headers: { ...auth, "if-match": etag },
            json: { jobtitle: "x" },
        })
        expect(staleWrite.status).toBe(412)
        expect((await sim.call("DELETE", `${API}/${path}`, { headers: auth })).status).toBe(204)
        expect((await get(path)).status).toBe(404)
        expect(sim.received.map(({ headers }) => headers["x-ms-dynamics-request-name"])).toEqual([
            "Create",
            "Update",
            "Delete",
        ])
    })
})

describe("writing what is refused", () => {
    it("makes a record a PATCH names that is not there, unless the caller demands it exists", async () => {
        const sim = await started()
        const { auth, get } = await connected(sim)
        const id = "11111111-2222-4333-a444-555555555555"

        const demanded = await sim.call("PATCH", `${API}/accounts(${id})`, {
            headers: { ...auth, "if-match": "*" },
            json: { name: "Oak Works" },
        })
        const upserted = await sim.call("PATCH", `${API}/accounts(${id})`, {
            headers: auth,
            json: { name: "Oak Works" },
        })

        expect([demanded.status, upserted.status]).toEqual([404, 204])
        expect(at((await get(`accounts(${id})`)).json, "name")).toBe("Oak Works")
        const again = await sim.call("PATCH", `${API}/accounts(${id})`, {
            headers: { ...auth, "if-none-match": "*" },
            json: { name: "x" },
        })
        expect(again.status).toBe(412)
    })

    it.each([
        [{ name: "x".repeat(161) }, 400],
        [{ name: 5 }, 400],
        [{ nosuch: 1 }, 400],
        [{ numberofemployees: 1.5 }, 400],
        [{ statecode: 1, statuscode: 1 }, 400],
        [{ _primarycontactid_value: "x" }, 400],
        [{ "primarycontactid@odata.bind": "contacts(00000000-0000-4000-a000-000000000001)" }, 404],
        [{ primarycontactid: { lastname: "x" } }, 501],
        [{ createdby: "x" }, 400],
        [{ transactioncurrencyid: "x" }, 501],
    ])("refuses the body %j with %i and makes nothing", async (json, status) => {
        const sim = await started()
        const { auth, get } = await connected(sim)

        const answer = await sim.call("POST", `${API}/accounts`, { headers: auth, json })

        expect(answer.status).toBe(status)
        expect((await get("accounts/$count")).text).toBe("2")
    })

    it("refuses a body that is no JSON object", async () => {
        const sim = await started()
        const { auth } = await connected(sim)

        const answer = await sim.call("POST", `${API}/accounts`, { headers: auth, body: "[1]" })

        expect(answer.status).toBe(400)
    })
})

describe("change tracking", () => {
    it("gives a delta link, then what changed and what was deleted since", async () => {
        const sim = await started()
        const { auth, get } = await connected(sim)
        const first = await get("contacts?$select=fullname", { prefer: "odata.track-changes,odata.maxpagesize=1" })
        const second = String(at(first.json, "@odata.nextLink"))
        const last = await get(second.slice(second.indexOf("contacts")), { prefer: "odata.maxpagesize=1" })
        const link = String(at(last.json, "@odata.deltaLink"))
        const delta = link.slice(link.indexOf("contacts"))
        expect(at(first.json, "@odata.deltaLink")).toBeUndefined()
        expect(rows((await get(delta)).json)).toEqual([])

        const gone = String(at(first.json, "value", 0, "contactid"))
        await sim.call("POST", `${API}/contacts`, { headers: auth, json: { lastname: "Pham" } })
        await sim.call("DELETE", `${API}/contacts(${gone})`, { headers: auth })
        const after = await get(delta)

        expect(rows(after.json).map((row) => at(row, "fullname") ?? at(row, "id"))).toEqual(["Pham", gone])
        expect(at(after.json, "value", 1, "reason")).toBe("deleted")
        expect(at(after.json, "value", 1, "@odata.context")).toBe(
            `${sim.origin}${API}/$metadata#contacts/$deletedEntity`,
        )
        expect(at(after.json, "@odata.deltaLink")).toMatch(/\$deltatoken=/)
        expect((await get(`contacts/$count?${/\$deltatoken=.*$/.exec(delta)?.[0] ?? ""}`)).text).toBe("2")
    })

    it("refuses a query it cannot track, and a token older than seven days", async () => {
        const sim = await started()
        const { get } = await connected(sim)
        const first = await get("leads", { prefer: "odata.track-changes" })
        const link = String(at(first.json, "@odata.deltaLink"))

        const filtered = await get("leads?$filter=statecode eq 0", { prefer: "odata.track-changes" })
        expect([filtered.status, at(filtered.json, "error", "message")]).toEqual([
            400,
            'The "filter" query parameter isn\'t supported when Change Tracking is enabled.',
        ])
        await sim.forward(8 * 24 * 3_600_000)
        const { get: later } = await connected(sim)
        const old = await later(link.slice(link.indexOf("leads")))

        expect([old.status, at(old.json, "error", "code")]).toEqual([400, "0x80044352"])
    })
})

describe("what the people do", () => {
    it("qualifies a lead into an account, a contact and an opportunity, and tells the app", async () => {
        const sim = await started()
        const leadId = String(at(await actOn(sim, "leads", word("leadCups")), "leadid"))

        const done = await sim.act("qualify", { leadId })

        expect(done.deliveryIds).toHaveLength(4)
        const { get } = await connected(sim)
        const lead = await get(`leads(${leadId})`)
        expect([at(lead.json, "statecode"), at(lead.json, "statuscode")]).toEqual([1, 3])
        const deals = await get(`opportunities?$filter=_originatingleadid_value eq ${leadId}`)
        expect(at(deals.json, "value", 0, "estimatedvalue")).toBe(48_000_000)
        await expect(sim.act("qualify", { leadId })).rejects.toThrow()
    })
})

describe("what the webhooks carry", () => {
    it("sends Win with the key in the address and a context that names the columns", async () => {
        const sim = await started()
        const deal = String(at(await actOn(sim, "opportunities", word("dealCups")), "opportunityid"))

        await sim.act("close", { opportunityId: deal, outcome: "won" })

        expect(sim.received.map(({ headers }) => headers["x-ms-dynamics-request-name"])).toEqual(["Update", "Win"])
        const [update] = sim.received
        expect(update?.path).toBe(`/webhook?code=${sim.settings.values.webhookKey ?? ""}`)
        expect(update?.headers["x-ms-dynamics-entity-name"]).toBe("opportunity")
        expect(update?.body).toContain('"\\/Date(')
        const context: unknown = await new Response(update?.body).json()
        expect(at(context, "MessageName")).toBe("Update")
        const attributes = at(context, "InputParameters", 0, "value", "Attributes")
        expect(Array.isArray(attributes) && attributes.map((each) => at(each, "key"))).toEqual(
            expect.arrayContaining(["statecode", "statuscode", "actualvalue", "opportunityid", "modifiedon"]),
        )
    })

    it("dates a deal closed before seven in the morning on the shop's day, not on the day of UTC", async () => {
        const sim = await started()
        // the clock starts at 03:00 UTC on the 15th: fifteen hours on it is 01:00 on the 16th where the shop is
        await sim.forward(15 * 3_600_000)
        const deal = String(at(await actOn(sim, "opportunities", word("dealCups")), "opportunityid"))

        await sim.act("close", { opportunityId: deal, outcome: "won" })

        expect(at(await actOn(sim, "opportunities", word("dealCups")), "actualclosedate")).toBe("2026-01-16")
    })

    it("proves itself by a header or a query pair when the step is set so", async () => {
        const sim = await started()
        await sim.configure({ webhookAuth: "HttpHeader", webhookAuthName: "X-Hook-Key" })
        await sim.act("account", { name: "Oak Works" })
        await sim.configure({ webhookAuth: "HttpQueryString", webhookAuthName: "secret" })
        await sim.act("account", { name: "Stone Works" })

        const [header, query] = sim.received

        expect(header?.headers["x-hook-key"]).toBe(sim.settings.values.webhookKey)
        expect(header?.path).toBe("/webhook")
        expect(query?.path).toBe(`/webhook?secret=${sim.settings.values.webhookKey ?? ""}`)
    })

    it("sends nothing for a step that is off, and keeps the key out of the log", async () => {
        const sim = await started()
        await sim.configure({ onDelete: "false" })
        const { deliveryIds, result } = await sim.act("contact", { lastname: "Pham" })
        await sim.act("delete", { contactId: String(at(result, "id")) })

        expect([deliveryIds.length, sim.received.length]).toEqual([1, 1])
        expect(JSON.stringify(await sim.log())).not.toContain(sim.settings.values.webhookKey)
    })
})

describe("what an action refuses", () => {
    it.each([
        ["web-lead", { profileId: "nobody" }],
        ["lead-status", { leadId: "x", status: "lost" }],
        ["contact", {}],
        ["account", {}],
        ["deal", { opportunityId: "x" }],
        ["delete", {}],
        ["close", { opportunityId: "x" }],
    ])("refuses %s with %j", async (name, input) => {
        const sim = await started()

        await expect(sim.act(name, input)).rejects.toThrow()
    })

    it("takes a lead from the web form and moves a deal", async () => {
        const sim = await started()
        const { result } = await sim.act("web-lead", { profileId: "p-an", company: "Sun Cafe" })
        expect(at(result, "columns", "companyname")).toBe("Sun Cafe")
        await sim.act("lead-status", { leadId: String(at(result, "id")), status: "contacted" })
        const deal = String(at(await actOn(sim, "opportunities", word("dealCups")), "opportunityid"))

        const moved = await sim.act("deal", { opportunityId: deal, salesstage: 3, closeprobability: 80 })

        expect(at(moved.result, "columns", "salesstage")).toBe(3)
    })

    it("retries once on 503 only", async () => {
        const sim = await started()
        sim.reply(503)
        await sim.act("account", { name: "One" })
        await sim.forward(60_000)
        expect(sim.received).toHaveLength(2)

        sim.reply(500)
        await sim.act("account", { name: "Hai" })
        await sim.forward(600_000)

        expect(sim.received).toHaveLength(3)
    })
})

describe("modes and shops", () => {
    it("answers its own shapes when it errs, and drops tokens when they expire", async () => {
        const sim = await started()
        const { get } = await connected(sim)

        await sim.setMode("error", { times: 1 })
        const failed = await get("leads")
        await sim.setMode("expired")
        const expired = await get("leads")
        const again = await connected(sim)

        expect([failed.status, at(failed.json, "error", "code")]).toEqual([500, "0x80040216"])
        expect([expired.status, (await again.get("leads")).status]).toEqual([401, 200])
    })

    it("keeps each shop's environment, keys and records apart", async () => {
        const sim = await started()
        const other = await sim.openShop({ name: "Cloud Shop" })
        const environments = [sim, other].map((each) => at(each.state, "environment"))
        expect(new Set(environments).size).toBe(2)
        const { auth, get } = await connected(other)
        await other.call("POST", `${API}/accounts`, { headers: auth, json: { name: "Only here" } })

        const here = await get("accounts")
        const there = await (await connected(sim)).get("accounts")

        expect(other.settings.values.clientId).not.toBe(sim.settings.values.clientId)
        expect(rows(here.json).map((row) => at(row, "name"))).toEqual(["Only here"])
        expect(rows(there.json)).toHaveLength(2)
    })
})
