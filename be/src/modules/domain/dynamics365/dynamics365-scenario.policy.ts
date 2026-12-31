import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { DynamicsRow, DynamicsState } from "./dynamics365.contracts"
import type { DynamicsPlace } from "./dynamics365-scenario.contracts"
import { stampOf } from "./dynamics365-write.policy"

type Moment = ScenarioMoment<DynamicsState>

type Step = ScenarioStepAt<DynamicsPlace>

const APP_TAKES_MS = 10_000
const APP_CALLS_MS = 30_000
const PROPOSE = 2

const openOf = (rows: ReadonlyArray<DynamicsRow>, column: string, text: string): DynamicsRow | undefined =>
    rows.findLast((row) => row.statecode === 0 && row.columns[column] === text)

const leadOf = ({ state }: Moment, subject: string) => openOf(state.tables.lead, "subject", subject)

const dealOf = ({ state }: Moment, subject: string) => openOf(state.tables.opportunity, "name", subject)

/** The customer asks on the web form for this, in the name of a company. */
export const dynamicsAsks = (title: ScenarioWords, subject: string, company: string): Step => ({
    do: "web-lead",
    title,
    input: ({ customer }) => ({ profileId: customer, subject, company }),
})

/** The seller says the lead was contacted. */
export const dynamicsContacts = (title: ScenarioWords, subject: string): Step => ({
    do: "lead-status",
    title,
    input: (moment) => {
        const lead = leadOf(moment, subject)
        return lead ? { leadId: lead.id, status: "contacted" } : null
    },
})

/** The seller qualifies the lead, which opens the opportunity. */
export const dynamicsQualifies = (title: ScenarioWords, subject: string): Step => ({
    do: "qualify",
    title,
    input: (moment) => {
        const lead = leadOf(moment, subject)
        return lead ? { leadId: lead.id, opportunity: true } : null
    },
})

/** The seller sends the offer: the opportunity moves to Propose with this value. */
export const dynamicsProposes = (title: ScenarioWords, subject: string, estimatedvalue: number): Step => ({
    do: "deal",
    title,
    input: (moment) => {
        const deal = dealOf(moment, subject)
        return deal ? { opportunityId: deal.id, salesstage: PROPOSE, estimatedvalue, closeprobability: 70 } : null
    },
})

/** The seller wins or loses the opportunity. */
export const dynamicsCloses = (title: ScenarioWords, subject: string, outcome: "won" | "out-sold"): Step => ({
    do: "close",
    title,
    input: (moment) => {
        const deal = dealOf(moment, subject)
        return deal ? { opportunityId: deal.id, outcome } : null
    },
})

/** The seller changes the phone number of a contact. */
export const dynamicsRenumbers = (title: ScenarioWords, telephone1: string): Step => ({
    do: "contact",
    title,
    input: ({ state }) => {
        const [person] = state.tables.contact
        return person ? { contactId: person.id, telephone1 } : null
    },
})

/** The app takes the webhooks of what was done last. */
export const dynamicsTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** Whether the app has written to a record of these since something was last done. */
const appWrote = (rows: ReadonlyArray<DynamicsRow>, { state, since }: Moment): boolean => {
    const from = stampOf(new Date(since))
    return rows.some((row) => row.modifiedby === state.appUserId && row.modifiedon >= from)
}

/** The app is expected to write to the lead the customer's form made. */
export const dynamicsAppMarks = (title: ScenarioWords, subject: string): Step => ({
    expect: "call",
    what: (moment) =>
        appWrote(
            moment.state.tables.lead.filter((row) => row.columns.subject === subject),
            moment,
        ),
    withinMs: APP_CALLS_MS,
    title,
})

/** The app is expected to make a lead for the customer who asked: a lead of its own since something was last done. */
export const dynamicsAppOpensLead = (title: ScenarioWords): Step => ({
    expect: "call",
    what: ({ state, since }) => {
        const from = stampOf(new Date(since))
        return state.tables.lead.some((row) => row.ownerid === state.appUserId && row.createdon >= from)
    },
    withinMs: APP_CALLS_MS,
    title,
})

/** The app is expected to write to a contact. */
export const dynamicsAppUpdates = (title: ScenarioWords): Step => ({
    expect: "call",
    what: (moment) => appWrote(moment.state.tables.contact, moment),
    withinMs: APP_CALLS_MS,
    title,
})

/** Whether change tracking has handed the app the latest change of a contact. */
export const dynamicsHasRead = ({ state }: Moment): boolean => {
    const last = state.changes.findLast((change) => change.table === "contact")
    return state.deltaRead !== undefined && state.deltaRead >= (last?.seq ?? 0)
}

/** The app is expected to read the changes of contacts with its delta link. */
export const dynamicsAppReads = (title: ScenarioWords): Step => ({
    expect: "call",
    what: dynamicsHasRead,
    withinMs: APP_CALLS_MS,
    title,
})
