import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { DynamicsRow, DynamicsState, DynamicsTable, DynamicsValue } from "./dynamics365.contracts"
import { DYNAMICS365_MESSAGES } from "./messages/dynamics365.messages"
import { titleOf } from "./dynamics365-value.policy"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const HEX_DIGITS = 38

const words = (key: string): string => DYNAMICS365_MESSAGES.vi[key] ?? ""

/** A GUID that the same shop and name always give. */
export const fixedGuid = (shopId: string, name: string): string => {
    const hex = BigInt(numberFrom(HEX_DIGITS, "dynamics365", shopId, name))
        .toString(16)
        .padStart(32, "0")
        .slice(-32)
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`
}

interface Sample {
    readonly name: string
    readonly ago: number
    readonly columns: Record<string, DynamicsValue>
    /** Lookup column to the sample record it points at, as `account:river`. */
    readonly lookups?: Readonly<Record<string, string>>
    readonly statuscode?: number
}

const SAMPLES: Readonly<Record<DynamicsTable, ReadonlyArray<Sample>>> = {
    account: [
        {
            name: "river",
            ago: 40 * DAY_MS,
            columns: {
                name: words("seed.accountRiver"),
                accountnumber: "KH-001",
                emailaddress1: "lienhe@gomsonglam.example.test",
                telephone1: "0900000021",
                address1_city: words("seed.city"),
                numberofemployees: 18,
            },
            lookups: { primarycontactid: "contact:ha" },
        },
        {
            name: "cloud",
            ago: 20 * DAY_MS,
            columns: {
                name: words("seed.accountCloud"),
                emailaddress1: "dathang@maytrang.example.test",
                telephone1: "0900000022",
                address1_city: words("seed.cityOther"),
                numberofemployees: 6,
            },
        },
    ],
    contact: [
        {
            name: "ha",
            ago: 39 * DAY_MS,
            columns: {
                firstname: words("seed.nameHa"),
                lastname: words("seed.familyLam"),
                emailaddress1: "ha.lam@example.test",
                telephone1: "0900000007",
                jobtitle: words("seed.jobBuyer"),
                address1_city: words("seed.city"),
            },
            lookups: { parentcustomerid: "account:river" },
        },
        {
            name: "nam",
            ago: 18 * DAY_MS,
            columns: {
                firstname: words("seed.nameNam"),
                lastname: words("seed.familyTran"),
                emailaddress1: "nam.tran@example.test",
                telephone1: "0900000012",
                jobtitle: words("seed.jobOwner"),
            },
            lookups: { parentcustomerid: "account:cloud" },
        },
    ],
    lead: [
        {
            name: "cups",
            ago: 5 * HOUR_MS,
            columns: {
                subject: words("seed.leadCups"),
                firstname: "Minh Anh",
                lastname: words("seed.familyDo"),
                companyname: words("seed.companyTea"),
                emailaddress1: "anh.do@example.test",
                telephone1: "0900000031",
                description: words("seed.leadCupsNote"),
                estimatedamount: 48_000_000,
                leadsourcecode: 8,
                leadqualitycode: 2,
            },
        },
        {
            name: "baskets",
            ago: 3 * DAY_MS,
            statuscode: 2,
            columns: {
                subject: words("seed.leadBaskets"),
                firstname: words("seed.nameBao"),
                lastname: words("seed.familyVu"),
                emailaddress1: "bao.vu@example.test",
                telephone1: "0900000032",
                description: words("seed.leadBasketsNote"),
                leadsourcecode: 9,
            },
        },
    ],
    opportunity: [
        {
            name: "cups",
            ago: 10 * DAY_MS,
            columns: {
                name: words("seed.dealCups"),
                estimatedvalue: 48_000_000,
                closeprobability: 60,
                salesstage: 2,
                stepname: words("seed.dealStep"),
                opportunityratingcode: 1,
            },
            lookups: { customerid: "account:river", parentcontactid: "contact:ha" },
        },
        {
            name: "cakes",
            ago: 8 * DAY_MS,
            columns: { name: words("seed.dealCakes"), estimatedvalue: 12_500_000, salesstage: 1 },
            lookups: { customerid: "account:cloud" },
        },
    ],
}

const tableNamed = (name: string): DynamicsTable =>
    name === "account" || name === "contact" || name === "lead" ? name : "opportunity"

/** The record one sample stands for. */
const rowOf = (now: Date, shopId: string, owner: string, table: DynamicsTable, sample: Sample): DynamicsRow => {
    const at = new Date(now.getTime() - sample.ago).toISOString().replaceAll(/\.\d{3}Z$/g, "Z")
    const lookups = Object.fromEntries(
        Object.entries(sample.lookups ?? {}).map(([column, target]) => {
            const [kind = "", name = ""] = target.split(":")
            const other = tableNamed(kind)
            return [column, { table: other, id: fixedGuid(shopId, `${other}:${name}`) }]
        }),
    )
    const row: DynamicsRow = {
        title: "",
        id: fixedGuid(shopId, `${table}:${sample.name}`),
        version: 40_000 + Number(numberFrom(2, shopId, table, sample.name)),
        createdon: at,
        modifiedon: at,
        statecode: 0,
        statuscode: sample.statuscode ?? 1,
        ownerid: owner,
        columns: { ...sample.columns },
        lookups,
    }
    row.title = titleOf(row)
    return row
}

/** Shows the shop as it is now: the organisation carries the name, logo and address its account at Microsoft says. */
export const dynamicsDress = (state: DynamicsState, shop: Opening["shop"], place: Opening["place"]): void => {
    state.organizationName = place?.name ?? shop.name
    state.environment = place?.fields.organization ?? state.environment
    state.logo = place?.logo ?? null
}

/** The data a shop starts with: the sample records at the built-in opening, nothing in a loaded or new shop. */
export const dynamicsSeed = (now: Date, { shop, content, place }: Opening): DynamicsState => {
    const appUserId = fixedGuid(shop.id, "user:app")
    const sellerId = fixedGuid(shop.id, "user:seller")
    const tableOf = (table: DynamicsTable): Array<DynamicsRow> =>
        content === "sample" ? SAMPLES[table].map((sample) => rowOf(now, shop.id, sellerId, table, sample)) : []
    const state: DynamicsState = {
        organizationName: "",
        logo: null,
        environment: shop.id.replaceAll(/[^a-z0-9]/g, "") || "org",
        organizationId: fixedGuid(shop.id, "organization"),
        businessUnitId: fixedGuid(shop.id, "businessunit"),
        appUserId,
        users: [
            { id: appUserId, fullname: "api-sim app" },
            { id: sellerId, fullname: words("seed.seller") },
        ],
        tables: {
            lead: tableOf("lead"),
            contact: tableOf("contact"),
            account: tableOf("account"),
            opportunity: tableOf("opportunity"),
        },
        changes: [],
        sequence: 0,
        forgotten: 0,
        tokens: [],
    }
    dynamicsDress(state, shop, place)
    return state
}
