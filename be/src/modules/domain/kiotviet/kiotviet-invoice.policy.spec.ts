import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { kiotvietWords } from "./kiotviet-words.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member, parsedBody, register } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.invoice.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

const SALE = {
    branchId: 41001,
    customerId: 9100001,
    totalPayment: 90_000,
    method: "Transfer",
    accountId: 4001,
    invoiceDetails: [{ productId: 5200001, quantity: 1 }],
}

afterEach(stopSimulations)

describe("/invoices", () => {
    it("lists by filter, with the receipts only when asked", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        const list = (query: Record<string, string>) => sim.call("GET", "/invoices", { headers, query })

        const mine = await list({ customerCode: "KH000001", includePayment: "true" })
        const cancelled = await list({ status: "2" })
        const plain = await list({})

        expect(mine.json).toMatchObject({
            total: 1,
            data: [
                {
                    code: "HD000001",
                    total: 180_000,
                    statusValue: kiotvietWords("status.invoiceDone"),
                    payments: [{ amount: 180_000 }],
                },
            ],
        })
        expect(member(cancelled.json, "total")).toBe(0)
        expect(member(plain.json, "data", 0, "payments")).toBeUndefined()
        await sim.close()
    })

    it("sells, takes the goods from stock and sends invoice and stock webhooks", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await register(sim, headers, "invoice.update", "stock.update", "customer.update")

        const made = await sim.call("POST", "/invoices", { headers, json: SALE })
        const stock = await sim.call("GET", "/products/5200001", { headers })

        expect(made.json).toMatchObject({ code: "HD000011", total: 90_000, payments: [{ accountId: 4001 }] })
        expect(member(stock.json, "inventories", 0, "onHand")).toBe(33)
        const bodies = sim.received.map((hook) => parsedBody(hook.body))
        expect(bodies.map((body) => member(body, "Notifications", 0, "Action"))).toEqual([
            "invoice.update.700123",
            "stock.update.700123",
            "customer.update.700123",
        ])
        expect(member(bodies[0], "Notifications", 0, "Data", 0)).toMatchObject({
            Code: "HD000011",
            Total: 90_000,
            InvoiceDetails: [{ ProductCode: "SP000001", Quantity: 1 }],
            Payments: [{ Method: "Transfer" }],
        })
        expect(member(bodies[1], "Notifications", 0, "Data", 0)).toMatchObject({ OnHand: 33, BranchId: 41001 })
        await sim.close()
    })
})

describe("changes of an invoice", () => {
    it("cancels by the id in the body, brings the goods back and then refuses changes", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const gone = await sim.call("DELETE", "/invoices", { headers, json: { id: 6300001, isVoidPayment: true } })
        const stock = await sim.call("GET", "/products/5200001", { headers })
        const change = await sim.call("PUT", "/invoices/6300001", { headers, json: { description: "x" } })

        expect(gone.json).toMatchObject({
            status: 2,
            statusValue: kiotvietWords("status.invoiceCancelled"),
            payments: [],
        })
        expect(member(stock.json, "inventories", 0, "onHand")).toBe(36)
        expect(change.status).toBe(400)
        await sim.close()
    })

    it("collects a debt with a receipt", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        const made = await sim.call("POST", "/invoices", { headers, json: { ...SALE, totalPayment: 0 } })
        const id = member(made.json, "id")

        const paid = await sim.call("POST", "/payments", {
            headers,
            json: { amount: 90_000, method: "Cash", invoiceId: id },
        })
        const after = await sim.call("GET", `/invoices/${String(id)}`, { headers })

        expect(paid.json).toMatchObject({ amount: 90_000, DocumentCode: "HD000011", invoiceId: id })
        expect(after.json).toMatchObject({ totalPayment: 90_000 })
        await sim.close()
    })

    it("refuses an unknown branch, customer, product and body", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        const post = (json: unknown) => sim.call("POST", "/invoices", { headers, json })

        const answers = [
            await post({ ...SALE, branchId: 1 }),
            await post({ ...SALE, customerId: 1 }),
            await post({ ...SALE, invoiceDetails: [{ productId: 1, quantity: 1 }] }),
            await sim.call("POST", "/invoices", { headers, body: "no" }),
        ]

        expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400, 400])
        await sim.close()
    })
})
