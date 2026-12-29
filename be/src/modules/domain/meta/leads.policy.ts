import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { missingObject } from "./errors.policy"
import type { GraphCall, GraphNode } from "./graph.contracts"
import { graphTime, readEdge, readNode } from "./graph.policy"
import { numericId } from "./ids.policy"
import type { MetaLead, MetaLeadForm, MetaPage, MetaState } from "./meta.contracts"
import { requirePage } from "./tokens.policy"
import { send } from "./webhook.policy"

const leadNode = (lead: MetaLead): GraphNode => ({
    id: lead.id,
    fields: {
        id: lead.id,
        created_time: graphTime(lead.at),
        form_id: lead.formId,
        field_data: Object.entries(lead.fields).map(([name, value]) => ({ name, values: [value] })),
    },
    defaults: ["created_time", "field_data"],
})

const formNode = (form: MetaLeadForm): GraphNode => ({
    id: form.id,
    fields: { id: form.id, name: form.name, status: "ACTIVE", page: { id: form.pageId } },
    defaults: ["name", "status"],
})

const pageOfForm = (state: MetaState, form: MetaLeadForm): MetaPage => {
    const page = state.pages.find((one) => one.id === form.pageId)
    if (!page) throw missingObject(form.id)
    return page
}

/** `GET /{page}/leadgen_forms`. */
export const listForms = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "leads_retrieval")
    const forms = call.context.state.leadForms.filter((form) => form.pageId === page.id)
    return readEdge(call, { nodes: forms.map((form) => formNode(form)) })
}

/** `GET /{form}` and `/{form}/leads`, newest lead first. */
export const readForm = (call: GraphCall, form: MetaLeadForm, edge: string | undefined): object => {
    requirePage(call, pageOfForm(call.context.state, form), "leads_retrieval")
    if (edge === undefined) return readNode(call, formNode(form))
    const leads = call.context.state.leads.filter((lead) => lead.formId === form.id).reverse()
    return readEdge(call, { nodes: leads.map((lead) => leadNode(lead)) })
}

/** `GET /{lead}`. */
export const readLead = (call: GraphCall, lead: MetaLead): object => {
    const form = call.context.state.leadForms.find((one) => one.id === lead.formId)
    if (!form) throw missingObject(lead.id)
    requirePage(call, pageOfForm(call.context.state, form), "leads_retrieval")
    return readNode(call, leadNode(lead))
}

/** A new lead with the webhooks it queued. */
export interface MadeLead {
    /** The lead as kept in the state. */
    readonly lead: MetaLead
    /** Ids of the `leadgen` webhooks queued; empty when the Page is not subscribed. */
    readonly deliveryIds: Array<string>
}

/** A person fills in a form: keeps the lead and queues `leadgen`. */
export const addLead = (context: SimulationContext<MetaState>, form: MetaLeadForm, profileId: string): MadeLead => {
    const profile = context.profiles.find((one) => one.id === profileId)
    const lead: MetaLead = {
        id: numericId("lead", form.id, String(context.nextNumber("lead", 1000))),
        formId: form.id,
        profileId,
        at: context.now().toISOString(),
        fields: {
            full_name: profile?.name ?? "",
            email: profile?.email ?? "",
            phone_number: profile ? `+${profile.phone}` : "",
        },
    }
    context.state.leads.push(lead)
    const created = Math.floor(context.now().getTime() / 1000)
    const deliveryIds = send(context, pageOfForm(context.state, form), {
        fields: ["leadgen"],
        object: "page",
        kind: "changes",
        type: "leadgen",
        item: {
            field: "leadgen",
            value: { leadgen_id: lead.id, page_id: form.pageId, form_id: form.id, created_time: created },
        },
    })
    return { lead, deliveryIds }
}
