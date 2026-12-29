import type { SimulationContext, SimulationRequest, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { ZaloTemplate } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError, zaloOk } from "./zalo-answer.policy"
import { zaloRoute } from "./zalo-route.policy"
import { ZALO_DAILY_QUOTA } from "./zalo.templates"
import { sendTemplate } from "./zalo-zbs-send.policy"

const PAGE = 100
// the numbers the list filter takes
const STATUS_NUMBERS: ReadonlyArray<ZaloTemplate["status"]> = ["ENABLE", "PENDING_REVIEW", "REJECT", "DISABLE"]

const status = (request: SimulationRequest, context: SimulationContext<ZaloStore>) => {
    const sent = context.state.templateMessages.find((message) => message.id === request.query.get("message_id"))
    if (!sent) return zaloError(-107, "Message id is invalid")
    return zaloOk(
        sent.deliveredAt === null
            ? { status: 0, message: "Message is sent to Zalo server but not delivered to user phone yet" }
            : {
                  delivery_time: String(Date.parse(sent.deliveredAt)),
                  status: 1,
                  message: "Message is delivered to user phone",
              },
    )
}

const list = (request: SimulationRequest, context: SimulationContext<ZaloStore>) => {
    const { query } = request
    const offset = Number(query.get("offset") ?? 0)
    const limit = Number(query.get("limit") ?? PAGE)
    if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > PAGE)
        return zaloError(-132, "Invalid parameter")
    const wanted = query.get("status")
    const found = context.state.templates.filter(
        (template) => wanted === null || template.status === STATUS_NUMBERS[Number(wanted) - 1],
    )
    const data = found.slice(offset, offset + limit).map((template) => ({
        templateId: Number(template.id),
        templateName: template.name,
        status: template.status,
        templateQuality: "HIGH",
    }))
    return zaloOk(data, { metadata: { total: found.length } })
}

const info = (request: SimulationRequest, context: SimulationContext<ZaloStore>) => {
    const template = context.state.templates.find((candidate) => candidate.id === request.query.get("template_id"))
    if (!template) return zaloError(-109, "Template id is invalid")
    return zaloOk({
        templateId: Number(template.id),
        templateName: template.name,
        status: template.status,
        listParams: template.params.map((param) => ({
            name: param.name,
            require: param.required,
            type: param.type,
            maxLength: param.maxLength,
            minLength: param.required ? 1 : 0,
            acceptNull: !param.required,
        })),
        listButtons: [],
        templateQuality: "HIGH",
    })
}

/** The ZBS Template Message API of `business.openapi.zalo.me`. */
export const ZALO_ZBS_ROUTES: ReadonlyArray<SimulationRoute<ZaloStore>> = [
    zaloRoute("POST", "/message/template", sendTemplate, "business"),
    zaloRoute("GET", "/message/status", status, "business"),
    zaloRoute(
        "GET",
        "/message/quota",
        (_, context) =>
            zaloOk({
                dailyQuota: String(ZALO_DAILY_QUOTA),
                remainingQuota: String(context.state.remainingQuota),
            }),
        "business",
    ),
    zaloRoute("GET", "/template/all", list, "business"),
    zaloRoute("GET", "/template/info/v2", info, "business"),
]
