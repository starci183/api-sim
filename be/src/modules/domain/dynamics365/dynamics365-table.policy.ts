import type { DynamicsTable, DynamicsTarget } from "./dynamics365.contracts"

/** What kind of value a column holds. */
export type DynamicsColumnType = "text" | "int" | "money" | "choice" | "datetime" | "date" | "guid"

/** One column of a table. */
export interface DynamicsColumn {
    /** The type of its values. */
    readonly type: DynamicsColumnType
    /** The longest text. */
    readonly max?: number
    /** The smallest number. */
    readonly min?: number
    /** The labels of a choice by value. */
    readonly choices?: Readonly<Record<number, string>>
    /** True when only the server writes it. */
    readonly readOnly?: boolean
}

/** One navigation property: the lookup column it writes and the table it points at. */
export interface DynamicsNavigation {
    /** The lookup column, read as `_<column>_value`. */
    readonly column: string
    /** The table it points at. */
    readonly target: DynamicsTarget
}

/** One table. */
export interface DynamicsTableInfo {
    /** The logical name. */
    readonly name: DynamicsTable
    /** The entity set name in addresses. */
    readonly set: string
    /** The primary key column. */
    readonly key: string
    /** The column a lookup to this table shows. */
    readonly primaryName: string
    /** The columns by logical name; the lookups stand in `navigations`. */
    readonly columns: Readonly<Record<string, DynamicsColumn>>
    /** The single-valued navigation properties by name. */
    readonly navigations: Readonly<Record<string, DynamicsNavigation>>
    /** The statuses allowed in each state, the first being the state's default. */
    readonly statuses: Readonly<Record<number, ReadonlyArray<number>>>
}

const text = (max: number): DynamicsColumn => ({ type: "text", max })
const choice = (choices: Readonly<Record<number, string>>): DynamicsColumn => ({ type: "choice", choices })
const money: DynamicsColumn = { type: "money", min: 0 }
const count: DynamicsColumn = { type: "int", min: 0 }
const day: DynamicsColumn = { type: "date" }

const LEAD_SOURCES = {
    1: "Advertisement",
    2: "Employee Referral",
    3: "External Referral",
    4: "Partner",
    5: "Public Relations",
    6: "Seminar",
    7: "Trade Show",
    8: "Web",
    9: "Word of Mouth",
    10: "Other",
}
const HEAT = { 1: "Hot", 2: "Warm", 3: "Cold" }
const STAGES = { 0: "Qualify", 1: "Develop", 2: "Propose", 3: "Close" }
const ACTIVE_STATES = { 0: "Active", 1: "Inactive" }
const ACTIVE_STATUSES = { 1: "Active", 2: "Inactive" }

/** The columns every table has. */
const common = (
    states: Readonly<Record<number, string>>,
    statuses: Readonly<Record<number, string>>,
): Readonly<Record<string, DynamicsColumn>> => ({
    statecode: choice(states),
    statuscode: choice(statuses),
    createdon: { type: "datetime", readOnly: true },
    modifiedon: { type: "datetime", readOnly: true },
})

const fullName: DynamicsColumn = { type: "text", max: 160, readOnly: true }
const owner: DynamicsNavigation = { column: "ownerid", target: "systemuser" }

/** The four tables, with the columns the simulator holds. */
export const DYNAMICS_TABLES: Readonly<Record<DynamicsTable, DynamicsTableInfo>> = {
    lead: {
        name: "lead",
        set: "leads",
        key: "leadid",
        primaryName: "fullname",
        columns: {
            subject: text(300),
            firstname: text(50),
            lastname: text(50),
            fullname: fullName,
            companyname: text(100),
            emailaddress1: text(100),
            telephone1: text(50),
            mobilephone: text(20),
            jobtitle: text(100),
            description: text(2000),
            estimatedamount: money,
            leadsourcecode: choice(LEAD_SOURCES),
            leadqualitycode: choice(HEAT),
            ...common(
                { 0: "Open", 1: "Qualified", 2: "Disqualified" },
                {
                    1: "New",
                    2: "Contacted",
                    3: "Qualified",
                    4: "Lost",
                    5: "Cannot Contact",
                    6: "No Longer Interested",
                    7: "Canceled",
                },
            ),
        },
        navigations: {
            parentaccountid: { column: "parentaccountid", target: "account" },
            parentcontactid: { column: "parentcontactid", target: "contact" },
            ownerid: owner,
        },
        statuses: { 0: [1, 2], 1: [3], 2: [4, 5, 6, 7] },
    },
    contact: {
        name: "contact",
        set: "contacts",
        key: "contactid",
        primaryName: "fullname",
        columns: {
            firstname: text(50),
            lastname: text(50),
            fullname: fullName,
            emailaddress1: text(100),
            telephone1: text(50),
            mobilephone: text(50),
            jobtitle: text(100),
            address1_city: text(80),
            description: text(2000),
            ...common(ACTIVE_STATES, ACTIVE_STATUSES),
        },
        navigations: {
            parentcustomerid_account: { column: "parentcustomerid", target: "account" },
            parentcustomerid_contact: { column: "parentcustomerid", target: "contact" },
            ownerid: owner,
        },
        statuses: { 0: [1], 1: [2] },
    },
    account: {
        name: "account",
        set: "accounts",
        key: "accountid",
        primaryName: "name",
        columns: {
            name: text(160),
            accountnumber: text(20),
            emailaddress1: text(100),
            telephone1: text(50),
            websiteurl: text(200),
            address1_city: text(80),
            revenue: money,
            numberofemployees: count,
            description: text(2000),
            ...common(ACTIVE_STATES, ACTIVE_STATUSES),
        },
        navigations: {
            primarycontactid: { column: "primarycontactid", target: "contact" },
            ownerid: owner,
        },
        statuses: { 0: [1], 1: [2] },
    },
    opportunity: {
        name: "opportunity",
        set: "opportunities",
        key: "opportunityid",
        primaryName: "name",
        columns: {
            name: text(300),
            estimatedvalue: money,
            actualvalue: money,
            estimatedclosedate: day,
            actualclosedate: day,
            closeprobability: { type: "int", min: 0, max: 100 },
            stepname: text(200),
            salesstage: choice(STAGES),
            opportunityratingcode: choice(HEAT),
            description: text(2000),
            ...common(
                { 0: "Open", 1: "Won", 2: "Lost" },
                { 1: "In Progress", 2: "On Hold", 3: "Won", 4: "Canceled", 5: "Out-Sold" },
            ),
        },
        navigations: {
            customerid_account: { column: "customerid", target: "account" },
            customerid_contact: { column: "customerid", target: "contact" },
            parentaccountid: { column: "parentaccountid", target: "account" },
            parentcontactid: { column: "parentcontactid", target: "contact" },
            originatingleadid: { column: "originatingleadid", target: "lead" },
            ownerid: owner,
        },
        statuses: { 0: [1, 2], 1: [3], 2: [4, 5] },
    },
}

/** The table behind an entity set name, when the simulator holds it. */
export const tableOfSet = (set: string): DynamicsTableInfo | null =>
    Object.values(DYNAMICS_TABLES).find((table) => table.set === set) ?? null

/** The lookup column of a `_x_value` name, when the table has it. */
export const lookupOf = (table: DynamicsTableInfo, name: string): string | null => {
    const column = name.startsWith("_") && name.endsWith("_value") ? name.slice(1, -"_value".length) : ""
    return Object.values(table.navigations).some((navigation) => navigation.column === column) ? column : null
}

/** The lookup columns of a table, each once. */
export const lookupColumns = (table: DynamicsTableInfo): Array<string> => [
    ...new Set(Object.values(table.navigations).map((navigation) => navigation.column)),
]

/** Columns Dataverse has and the simulator does not hold: naming one is not the caller's mistake. */
const NOT_HELD =
    /^(?:transactioncurrencyid|_transactioncurrencyid_value|_createdby_value|_modifiedby_value|_owninguser_value|_owningteam_value|_owningbusinessunit_value|versionnumber|exchangerate|overriddencreatedon|.+_base|address[123]_(?!city$).+)$/

/** Whether a name is a real column that the simulator leaves out. */
export const isColumnLeftOut = (name: string): boolean => NOT_HELD.test(name)
