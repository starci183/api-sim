import type {
    DeskData,
    DeskJob,
    DeskKind,
    DeskReader,
    DeskRow,
    DeskWords,
    SimulationActionBody,
    DynamicsStateRow,
    DynamicsStateData,
} from "@/modules/types"
import { dynamicsStateOf } from "@/modules/vendor-state"
import type { BadgeTone } from "@starci/grammar/common"

const LAST_STAGE = 3
const CONTACTED = 2

/** The word and the colour of each status of a lead and of an opportunity. */
const LEAD_TONES: Readonly<Record<number, BadgeTone>> = {
    1: "warning",
    2: "info",
    3: "success",
    4: "danger",
    5: "danger",
    6: "danger",
    7: "muted",
}
const DEAL_TONES: Readonly<Record<number, BadgeTone>> = {
    1: "info",
    2: "warning",
    3: "success",
    4: "muted",
    5: "danger",
}

const text = (row: DynamicsStateRow, column: string): string => String(row.columns[column] ?? "")

const joined = (...parts: ReadonlyArray<string>): string => parts.filter((part) => part !== "").join(" · ")

const nameOf = (row: DynamicsStateRow): string =>
    [text(row, "firstname"), text(row, "lastname")].filter((part) => part !== "").join(" ")

/** What the form that changes a record starts with: the record's own values, so none is replaced by a sample. */
const filledWith = (
    row: DynamicsStateRow,
    id: string,
    columns: ReadonlyArray<string>,
): Readonly<Record<string, string>> => ({
    ...Object.fromEntries(columns.map((column): readonly [string, string] => [column, text(row, column)])),
    [id]: row.id,
})

/** The columns that are filled, each with its word. */
const factsOf = (row: DynamicsStateRow, words: DeskWords, columns: ReadonlyArray<string>) =>
    columns.flatMap((column) => {
        const value = text(row, column)
        return value === "" ? [] : [{ id: column, term: words(`fields.${column}`), description: value }]
    })

const runs = (id: string, label: string, action: string, body: SimulationActionBody): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: { action, body },
    ask: null,
})

const gives = (job: DeskJob): DeskJob => ({ ...job, isDanger: true })

const asks = (id: string, label: string, actionId: string, values: Readonly<Record<string, string>>): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: null,
    ask: { actionId: `dynamics365.${actionId}`, values },
})

const leadRow = (row: DynamicsStateRow, words: DeskWords): DeskRow => {
    const isOpen = row.statecode === 0
    const calls = [runs("contacted", words("jobs.contacted"), "lead-status", { leadId: row.id, status: "contacted" })]
    const jobs = [
        runs("qualify", words("jobs.qualify"), "qualify", { leadId: row.id, opportunity: true }),
        ...(row.statuscode === CONTACTED ? [] : calls),
        gives(runs("lost", words("jobs.lost"), "lead-status", { leadId: row.id, status: "lost" })),
    ]
    return {
        id: row.id,
        title: text(row, "subject") || row.title,
        detail: joined(nameOf(row), text(row, "companyname")),
        status: words(`leadStatus.${row.statuscode}`),
        tone: LEAD_TONES[row.statuscode] ?? "muted",
        facts: factsOf(row, words, ["telephone1", "emailaddress1", "description"]),
        jobs: isOpen ? jobs : [],
        note: isOpen ? "" : words("closed.lead"),
    }
}

const dealJobs = (row: DynamicsStateRow, words: DeskWords): ReadonlyArray<DeskJob> => {
    const stage = Number(row.columns.salesstage ?? 0)
    const next = stage + 1
    const move =
        stage < LAST_STAGE
            ? [
                  runs("stage", words("jobs.stage", { stage: words(`stage.${next}`) }), "deal", {
                      opportunityId: row.id,
                      salesstage: next,
                  }),
              ]
            : []
    return [
        runs("won", words("jobs.won"), "close", { opportunityId: row.id, outcome: "won" }),
        ...move,
        gives(runs("sold", words("jobs.sold"), "close", { opportunityId: row.id, outcome: "out-sold" })),
    ]
}

const dealRow = (row: DynamicsStateRow, words: DeskWords): DeskRow => {
    const isOpen = row.statecode === 0
    const stage = words(`stage.${Number(row.columns.salesstage ?? 0)}`)
    const value = row.columns.estimatedvalue
    const money = typeof value === "number" ? words("money", { value }) : ""
    return {
        id: row.id,
        title: text(row, "name") || row.title,
        detail: joined(stage, money),
        status: words(`dealStatus.${row.statuscode}`),
        tone: DEAL_TONES[row.statuscode] ?? "muted",
        facts: factsOf(row, words, ["closeprobability", "actualclosedate"]),
        jobs: isOpen ? dealJobs(row, words) : [],
        note: isOpen ? "" : words("closed.opportunity"),
    }
}

const contactRow = (row: DynamicsStateRow, words: DeskWords): DeskRow => ({
    id: row.id,
    title: nameOf(row) || row.title,
    detail: joined(text(row, "jobtitle"), text(row, "telephone1")),
    status: words(row.statecode === 0 ? "active" : "inactive"),
    tone: row.statecode === 0 ? "success" : "muted",
    facts: factsOf(row, words, ["emailaddress1", "telephone1", "jobtitle"]),
    jobs: [
        asks(
            "edit",
            words("jobs.edit"),
            "contact",
            filledWith(row, "contactId", ["firstname", "lastname", "emailaddress1", "telephone1", "jobtitle"]),
        ),
        gives(runs("delete", words("jobs.delete"), "delete", { contactId: row.id })),
    ],
    note: "",
})

const accountRow = (row: DynamicsStateRow, words: DeskWords): DeskRow => ({
    id: row.id,
    title: text(row, "name") || row.title,
    detail: joined(text(row, "address1_city"), text(row, "telephone1")),
    status: words(row.statecode === 0 ? "active" : "inactive"),
    tone: row.statecode === 0 ? "success" : "muted",
    facts: factsOf(row, words, ["emailaddress1", "telephone1", "address1_city"]),
    jobs: [
        asks(
            "edit",
            words("jobs.edit"),
            "account",
            filledWith(row, "accountId", ["name", "emailaddress1", "telephone1", "address1_city"]),
        ),
    ],
    note: "",
})

/** The newest first; records made in the same second keep the later one first. */
const newest = (rows: ReadonlyArray<DynamicsStateRow>): ReadonlyArray<DynamicsStateRow> =>
    rows.toReversed().toSorted((left, right) => right.createdon.localeCompare(left.createdon))

const kindOf = (
    id: string,
    words: DeskWords,
    rows: ReadonlyArray<DynamicsStateRow>,
    row: (each: DynamicsStateRow, say: DeskWords) => DeskRow,
): DeskKind => ({
    id,
    label: words(`kinds.${id}`),
    empty: words(`empty.${id}`),
    rows: newest(rows).map((each) => row(each, words)),
})

/** The words of Sales Hub's own screens, which its skin draws. */
const APP_WORDS: ReadonlyArray<string> = [
    "app",
    "hub",
    "new",
    "rows",
    "nothing",
    "saved",
    "owner",
    "status",
    "summary",
    "details",
    "related",
    "timeline",
    "createdOn",
    "modifiedOn",
    "active",
    "process",
    "lostStage",
    "qualify",
    "develop",
    "propose",
    "close",
    "contacted",
    "disqualify",
    "closeWon",
    "closeLost",
    "nextStage",
    "edit",
    "delete",
    "back",
    "readOnly",
    "won",
    "description",
    "outcome",
    "canceled",
    "outsold",
    "lost",
    "lead",
    "contact",
    "account",
    "opportunity",
    "one_lead",
    "one_contact",
    "one_account",
    "one_opportunity",
    "view_lead",
    "view_contact",
    "view_account",
    "view_opportunity",
    "name",
    "topic",
    "reason",
    "phone",
    "email",
    "company",
    "jobtitle",
    "firstname",
    "lastname",
    "city",
    "accountName",
    "contactName",
    "estimated",
    "estimatedDate",
    "actual",
    "closedDate",
    "website",
    "home",
    "activities",
    "dashboards",
    "competitors",
    "quotes",
    "orders",
    "invoices",
    "products",
    "qualifyTitle",
    "qualifyIntro",
    "qualified",
    "linked",
    "finish",
    "auto",
    "closeTitle",
    "closeIntro",
    "ok",
    "cancel",
    "save",
    "quick",
    "editTitle",
    "loading",
    "notPlayed",
]

const appWords = (words: DeskWords): Readonly<Record<string, string>> =>
    Object.fromEntries(APP_WORDS.map((key): readonly [string, string] => [key, words(`app.${key}`)]))

/** What the screens write for one record. */
const shownOf = (table: string, row: DynamicsStateRow, words: DeskWords): Readonly<Record<string, string>> => ({
    createdon: words("moment", { at: new Date(row.createdon) }),
    modifiedon: words("moment", { at: new Date(row.modifiedon) }),
    reason: words(`app.statuses.${table}.${row.statuscode}`),
    ...Object.fromEntries(
        ["estimatedvalue", "actualvalue"].flatMap((column) => {
            const value = row.columns[column]
            return typeof value === "number" ? [[column, words("money", { value })]] : []
        }),
    ),
    ...Object.fromEntries(
        ["estimatedclosedate", "actualclosedate"].flatMap((column) => {
            const value = row.columns[column]
            return typeof value === "string" ? [[column, words("day", { at: new Date(value) })]] : []
        }),
    ),
})

const shownByRow = (tables: DynamicsStateData["tables"], words: DeskWords) =>
    Object.fromEntries(
        Object.entries(tables).flatMap(([table, rows]) =>
            rows.map((row): readonly [string, Readonly<Record<string, string>>] => [
                row.id,
                shownOf(table, row, words),
            ]),
        ),
    )

/** The sales desk of Dynamics 365: leads, opportunities, contacts and companies. */
export const readDynamicsDesk: DeskReader = (state, words): DeskData => {
    const data = dynamicsStateOf(state)
    const tables = data?.tables ?? { lead: [], contact: [], account: [], opportunity: [] }
    return {
        state: data
            ? { vendor: "dynamics365", data, words: appWords(words), shown: shownByRow(data.tables, words) }
            : null,
        title: words("title"),
        organization: data ? joined(data.organizationName, `${data.environment}.crm.example.test`) : "",
        address: data ? `${data.environment}.crm.example.test` : "",
        kinds: [
            kindOf("lead", words, tables.lead, leadRow),
            kindOf("opportunity", words, tables.opportunity, dealRow),
            kindOf("contact", words, tables.contact, contactRow),
            kindOf("account", words, tables.account, accountRow),
        ],
    }
}
