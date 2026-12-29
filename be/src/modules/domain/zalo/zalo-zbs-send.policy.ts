import type { SimulationContext, SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import type { ZaloTemplate, ZaloTemplateMessage, ZaloTemplateParam } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError, zaloOk } from "./zalo-answer.policy"
import { jsonOf } from "./zalo-body.policy"
import { zaloTemplateSchema, type ZaloTemplateBody } from "./zalo.schema"
import { ZALO_DAILY_QUOTA } from "./zalo.templates"

const PHONE = /^84\d{8,10}$/
const ID_HEX = 20
const TRACKING_MAX = 48

/** The parameters as text. */
type Data = Readonly<Record<string, string>>

const valid = (param: ZaloTemplateParam, value: string): boolean => {
    if (value.length > param.maxLength) return false
    return param.type === "NUMBER" || param.type === "CURRENCY" ? /^\d+$/.test(value) : true
}

const dataFault = (template: ZaloTemplate, data: Data): SimulationResponse | null => {
    const missing = template.params.find((param) => param.required && (data[param.name] ?? "") === "")
    if (missing) return zaloError(-111, `Template data is missing: ${missing.name}`)
    const bad = template.params.find((param) => data[param.name] !== undefined && !valid(param, data[param.name] ?? ""))
    return bad ? zaloError(-132, `Invalid parameter: ${bad.name}`) : null
}

const filled = (template: ZaloTemplate, data: Data): string =>
    template.params.reduce((body, { name }) => body.replaceAll(`<${name}>`, () => data[name] ?? ""), template.body)

/** A send that passed every check. */
interface Accepted {
    readonly phone: string
    readonly profileId: string
    readonly template: ZaloTemplate
    readonly data: Data
    readonly trackingId: string
}

const checked = (body: ZaloTemplateBody, context: SimulationContext<ZaloStore>): Accepted | SimulationResponse => {
    const phone = body.phone ?? ""
    if (!PHONE.test(phone)) return zaloError(-108, "Phone number is invalid")
    const template = context.state.templates.find((candidate) => candidate.id === String(body.template_id))
    if (!template) return zaloError(-109, "Template id is invalid")
    if (template.status !== "ENABLE") return zaloError(-131, "Template is not approved")
    const trackingId = body.tracking_id ?? ""
    if (trackingId === "" || trackingId.length > TRACKING_MAX) return zaloError(-132, "Invalid parameter: tracking_id")
    const data = Object.fromEntries(Object.entries(body.template_data ?? {}).map(([key, value]) => [key, `${value}`]))
    const fault = dataFault(template, data)
    if (fault) return fault
    const profile = context.profiles.find((candidate) => candidate.phone === phone)
    if (!profile) return zaloError(-118, "Zalo account does not exist or is inactive")
    if (context.state.remainingQuota <= 0) return zaloError(-144, "OA has exceeded the daily sending quota")
    return { phone, profileId: profile.id, template, data, trackingId }
}

/** `POST /message/template` of `business.openapi.zalo.me`: a template message to a phone. */
export const sendTemplate = (request: SimulationRequest, context: SimulationContext<ZaloStore>): SimulationResponse => {
    const body = jsonOf(request, zaloTemplateSchema)
    if (!body) return zaloError(-132, "Invalid parameter")
    const accepted = checked(body, context)
    if ("status" in accepted) return accepted
    const { template, data, ...who } = accepted
    const sent: ZaloTemplateMessage = {
        ...who,
        id: context.randomHex(ID_HEX),
        templateId: template.id,
        data,
        text: filled(template, data),
        at: context.now().toISOString(),
        deliveredAt: null,
        deliveryId: null,
    }
    context.state.templateMessages.unshift(sent)
    context.state.remainingQuota -= 1
    return zaloOk({
        msg_id: sent.id,
        sent_time: String(context.now().getTime()),
        quota: { dailyQuota: String(ZALO_DAILY_QUOTA), remainingQuota: String(context.state.remainingQuota) },
    })
}
