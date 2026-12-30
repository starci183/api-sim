import type { INestApplicationContext, Provider } from "@nestjs/common"
import { MISA_VENDOR } from "@modules/domain/misa"
import { isRecord } from "@modules/platform/primitives"
import { createSimulationHarness, simulationProviders, type SimulationHarness } from "./simulation-harness.builder"

/** The token a spec reads the vendor by. */
export const MISA_SUBJECT: unique symbol = Symbol("misa.vendor")

/** The base path of every call. */
export const MISA_BASE = "/apis/amiskt/v1"

/** Longer than MISA takes to process a request. */
export const MISA_WAIT_MS = 2500

/** The providers of MISA AMIS on the harness; a spec compiles the testing module over them. */
export const misaProviders = (): Array<Provider> => [
    { provide: MISA_SUBJECT, useFactory: () => MISA_VENDOR },
    ...simulationProviders(MISA_VENDOR),
]

/** MISA AMIS running for the built-in shop. */
export const misaSimulation = (
    moduleRef: INestApplicationContext,
    vendor: typeof MISA_VENDOR,
): Promise<SimulationHarness> => createSimulationHarness(moduleRef, vendor)

/** One member of an answer. */
export const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** The JSON a text holds, or an empty object when it is none. */
export const readJson = (text: string | undefined): unknown => {
    try {
        const value: unknown = JSON.parse(text ?? "{}")
        return value
    } catch (error) {
        return { unreadable: String(error) }
    }
}

/** An app of one shop with a token. */
export interface MisaApp {
    /** The ClientID of the app. */
    readonly clientId: string
    /** The headers its calls carry. */
    readonly headers: Readonly<Record<string, string>>
    /** One call with those headers. */
    readonly post: (path: string, body: unknown) => ReturnType<SimulationHarness["call"]>
}

/** An app of one shop with a token: the headers its calls carry, and the calls themselves. */
export const misaApp = async (sim: SimulationHarness): Promise<MisaApp> => {
    const clientId = sim.settings.values.clientId ?? ""
    const { json } = await sim.call("POST", `${MISA_BASE}/token`, {
        headers: { clientid: clientId },
        json: { access_code: sim.settings.values.accessCode, org_company_code: "demoshop" },
    })
    const headers = { clientid: clientId, "x-misa-accesstoken": String(at(json, "Data", "access_token")) }
    const post: MisaApp["post"] = (path, body) => sim.call("POST", `${MISA_BASE}/${path}`, { headers, json: body })
    return { clientId, headers, post }
}

/** A sales voucher with every required field. */
export const misaSale = (
    orgRefId: string,
    extra: Readonly<Record<string, unknown>> = {},
): Readonly<Record<string, unknown>> => ({
    voucher_type: 13,
    reftype: 3530,
    org_refid: orgRefId,
    org_refno: "SO-1044",
    branch_id: "a1d4e7c2-0b95-4f31-8c6a-2e9f70b13d55",
    account_object_code: "KH0001",
    is_sale_with_outward: true,
    refdate: "2026-01-15",
    posted_date: "2026-01-15",
    total_sale_amount: 450_000,
    total_sale_amount_oc: 450_000,
    total_discount_amount: 0,
    total_discount_amount_oc: 0,
    total_vat_amount: 45_000,
    total_vat_amount_oc: 45_000,
    total_amount: 495_000,
    total_amount_oc: 495_000,
    detail: [{ sort_order: 1, inventory_item_code: "LY01", quantity: 3, unit_price: 150_000, amount: 450_000 }],
    ...extra,
})
