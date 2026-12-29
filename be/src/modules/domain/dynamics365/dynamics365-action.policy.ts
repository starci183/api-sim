import type { SimulationAction, SimulationContext } from "@modules/platform/simulation"
import type { DynamicsRow, DynamicsState, DynamicsTable, DynamicsValue } from "./dynamics365.contracts"
import { Dynamics365Error, Dynamics365ErrorCode } from "./errors/dynamics365.error"
import { DYNAMICS365_MESSAGES } from "./messages/dynamics365.messages"
import {
    dynamicsAccountSchema,
    dynamicsCloseSchema,
    dynamicsContactSchema,
    dynamicsDealSchema,
    dynamicsDeleteSchema,
    dynamicsLeadStatusSchema,
    dynamicsQualifySchema,
    dynamicsWebLeadSchema,
    type DynamicsReader,
} from "./dynamics365.schema"
import { guidOf } from "./dynamics365-value.policy"
import { createRow, deleteRow, updateRow, type DynamicsWrite, type DynamicsWritten } from "./dynamics365-write.policy"

type Context = SimulationContext<DynamicsState>

const LEAD_STATUS = { contacted: 2, lost: 4, "cannot-contact": 5, "no-longer-interested": 6, canceled: 7 }
const OUTCOME = { won: 3, canceled: 4, "out-sold": 5 }
const WEB_SOURCE = 8

const example = (key: string): string => DYNAMICS365_MESSAGES.vi[`example.${key}`] ?? ""

const refused = (message: string): Dynamics365Error =>
    new Dynamics365Error({ code: Dynamics365ErrorCode.InputInvalid, params: { message } })

const inputOf = <T>(input: unknown, schema: DynamicsReader<T>, shape: string): T => {
    const result = schema.safeParse(input)
    if (result.success) return result.data
    throw refused(`Send ${shape}.`)
}

/** The seller who acts on the screen. */
const sellerOf = ({ state }: Context): string => state.users.at(-1)?.id ?? state.appUserId

const find = (context: Context, table: DynamicsTable, id: string): DynamicsRow => {
    const found = context.state.tables[table].find((row) => row.id === id)
    if (!found) throw refused(`There is no ${table} with this id.`)
    return found
}

/** The columns a person filled in; an absent one is left as it is. */
const given = (columns: Readonly<Record<string, DynamicsValue | undefined>>): Record<string, DynamicsValue> =>
    Object.fromEntries(Object.entries(columns).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])))

const make = (context: Context, table: DynamicsTable, write: DynamicsWrite): DynamicsWritten =>
    createRow(context, table, write, { userId: sellerOf(context), id: guidOf(context.randomHex(32)) })

const change = (context: Context, table: DynamicsTable, row: DynamicsRow, write: DynamicsWrite): DynamicsWritten =>
    updateRow(context, table, row, write, sellerOf(context))

const answered = ({ row, deliveryIds }: DynamicsWritten) => ({ deliveryIds, result: row })

const webLead = (input: unknown, context: Context) => {
    const body = inputOf(input, dynamicsWebLeadSchema, '{"profileId": text, "subject"?: text}')
    const profile = context.profiles.find((candidate) => candidate.id === body.profileId)
    if (!profile) throw refused("There is no such profile.")
    // a Vietnamese name starts with the family name
    const [lastname = "", ...rest] = profile.name.split(" ")
    const columns = given({
        subject: body.subject ?? DYNAMICS365_MESSAGES.vi["example.leadSubject"],
        firstname: rest.join(" "),
        lastname,
        companyname: body.company,
        description: body.description,
        emailaddress1: profile.email,
        telephone1: `0${profile.phone.replace(/^84/, "")}`,
        leadsourcecode: WEB_SOURCE,
    })
    return answered(make(context, "lead", { columns }))
}

const openLead = (context: Context, id: string): DynamicsRow => {
    const row = find(context, "lead", id)
    if (row.statecode !== 0) throw refused("This lead is closed.")
    return row
}

const leadStatus = (input: unknown, context: Context) => {
    const body = inputOf(input, dynamicsLeadStatusSchema, '{"leadId": text, "status": text}')
    const row = openLead(context, body.leadId)
    const statecode = body.status === "contacted" ? 0 : 2
    return answered(change(context, "lead", row, { columns: { statecode, statuscode: LEAD_STATUS[body.status] } }))
}

/** What the lead of a company and a person turns into: the company, the person and the opportunity. */
const qualify = (input: unknown, context: Context) => {
    const body = inputOf(input, dynamicsQualifySchema, '{"leadId": text, "opportunity"?: true or false}')
    const lead = openLead(context, body.leadId)
    const { columns } = lead
    const account = columns.companyname
        ? make(context, "account", { columns: given({ name: columns.companyname, telephone1: columns.telephone1 }) })
        : null
    const parent = account ? { table: "account" as const, id: account.row.id } : null
    const contact = make(context, "contact", {
        columns: given({
            firstname: columns.firstname,
            lastname: columns.lastname,
            emailaddress1: columns.emailaddress1,
            telephone1: columns.telephone1,
            jobtitle: columns.jobtitle,
        }),
        lookups: { parentcustomerid: parent },
    })
    const person = { table: "contact" as const, id: contact.row.id }
    const deal =
        (body.opportunity ?? true)
            ? make(context, "opportunity", {
                  columns: given({
                      name: columns.subject,
                      estimatedvalue: columns.estimatedamount,
                      salesstage: 0,
                  }),
                  lookups: {
                      customerid: parent ?? person,
                      originatingleadid: { table: "lead", id: lead.id },
                  },
              })
            : null
    const closed = change(context, "lead", lead, {
        columns: { statecode: 1, statuscode: 3 },
        lookups: { parentaccountid: parent, parentcontactid: person },
    })
    const made = [account, contact, deal, closed].flatMap((step) => step?.deliveryIds ?? [])
    return {
        deliveryIds: made,
        result: {
            lead: closed.row,
            account: account?.row ?? null,
            contact: contact.row,
            opportunity: deal?.row ?? null,
        },
    }
}

const contact = (input: unknown, context: Context) => {
    const { contactId, accountId, ...fields } = inputOf(input, dynamicsContactSchema, '{"lastname": text}')
    const lookups = accountId
        ? { parentcustomerid: { table: "account" as const, id: find(context, "account", accountId).id } }
        : {}
    const write = { columns: given(fields), lookups }
    if (contactId) return answered(change(context, "contact", find(context, "contact", contactId), write))
    if (!fields.lastname) throw refused("A new contact needs a last name.")
    return answered(make(context, "contact", write))
}

const account = (input: unknown, context: Context) => {
    const { accountId, ...fields } = inputOf(input, dynamicsAccountSchema, '{"name": text}')
    const write = { columns: given(fields) }
    if (accountId) return answered(change(context, "account", find(context, "account", accountId), write))
    if (!fields.name) throw refused("A new account needs a name.")
    return answered(make(context, "account", write))
}

const openDeal = (context: Context, id: string): DynamicsRow => {
    const row = find(context, "opportunity", id)
    if (row.statecode !== 0) throw refused("This opportunity is closed.")
    return row
}

const deal = (input: unknown, context: Context) => {
    const { opportunityId, ...fields } = inputOf(input, dynamicsDealSchema, '{"opportunityId": text}')
    const columns = given(fields)
    if (Object.keys(columns).length === 0) throw refused("Say what changes: the stage, the value or the probability.")
    return answered(change(context, "opportunity", openDeal(context, opportunityId), { columns }))
}

const close = (input: unknown, context: Context) => {
    const body = inputOf(input, dynamicsCloseSchema, '{"opportunityId": text, "outcome": won, canceled or out-sold}')
    const row = openDeal(context, body.opportunityId)
    const won = body.outcome === "won"
    const columns = given({
        statecode: won ? 1 : 2,
        statuscode: OUTCOME[body.outcome],
        actualvalue: body.actualvalue ?? (won ? (row.columns.estimatedvalue ?? undefined) : undefined),
        actualclosedate: context.now().toISOString().slice(0, 10),
    })
    return answered(change(context, "opportunity", row, { columns }))
}

const remove = (input: unknown, context: Context) => {
    const body = inputOf(input, dynamicsDeleteSchema, '{"leadId"?: text, "contactId"?: text, ...}')
    const wanted: Array<[DynamicsTable, string | undefined]> = [
        ["lead", body.leadId],
        ["contact", body.contactId],
        ["account", body.accountId],
        ["opportunity", body.opportunityId],
    ]
    const [only, ...more] = wanted.filter((entry): entry is [DynamicsTable, string] => entry[1] !== undefined)
    if (!only || more.length > 0) throw refused("Name exactly one record.")
    const [table, id] = only
    return answered(deleteRow(context, table, find(context, table, id), sellerOf(context)))
}

/** What the people of the company do in Dynamics. */
export const DYNAMICS_ACTIONS: ReadonlyArray<SimulationAction<DynamicsState>> = [
    {
        name: "web-lead",
        summary: "A person fills in the web form and a lead arrives.",
        input: dynamicsWebLeadSchema,
        example: { profileId: "p-an" },
        run: webLead,
    },
    {
        name: "lead-status",
        summary: "The seller marks a lead contacted or disqualifies it.",
        input: dynamicsLeadStatusSchema,
        example: { leadId: "the id of an open lead", status: "contacted" },
        run: leadStatus,
    },
    {
        name: "qualify",
        summary: "The seller qualifies a lead: an account, a contact and an opportunity are made.",
        input: dynamicsQualifySchema,
        example: { leadId: "the id of an open lead" },
        run: qualify,
    },
    {
        name: "contact",
        summary: "The seller adds a contact or changes one.",
        input: dynamicsContactSchema,
        example: { lastname: example("lastname"), firstname: example("firstname") },
        run: contact,
    },
    {
        name: "account",
        summary: "The seller adds an account or changes one.",
        input: dynamicsAccountSchema,
        example: { name: example("account") },
        run: account,
    },
    {
        name: "deal",
        summary: "The seller moves an opportunity to a stage or changes its value.",
        input: dynamicsDealSchema,
        example: { opportunityId: "the id of an open opportunity", salesstage: 2 },
        run: deal,
    },
    {
        name: "close",
        summary: "The seller wins or loses an opportunity.",
        input: dynamicsCloseSchema,
        example: { opportunityId: "the id of an open opportunity", outcome: "won" },
        run: close,
    },
    {
        name: "delete",
        summary: "An administrator deletes a record.",
        input: dynamicsDeleteSchema,
        example: { contactId: "the id of a contact" },
        run: remove,
    },
]
