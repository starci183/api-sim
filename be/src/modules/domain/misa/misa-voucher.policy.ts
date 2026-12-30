import type { SimulationContext, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { MisaRequest, MisaStore } from "./misa.contracts"
import { misaBadParam, misaError, misaOk } from "./misa-answer.policy"
import { MISA_MESSAGES } from "./messages/misa.messages"
import { MISA_CALLBACK_TYPES, MISA_PROCESSING_MS, sendCallback, type MisaResult } from "./misa-callback.policy"
import { misaGuid, misaTime } from "./misa-format.policy"
import { MISA_LIMITS, misaRoute } from "./misa-token.policy"
import { misaDeleteSchema, misaSaveSchema, misaStatusSchema, type MisaRecord } from "./misa.schema"

const MAX_LINES = 500
const KEPT_REQUESTS = 200

const MONEY = ["sale_amount", "amount", "discount_amount", "vat_amount"].flatMap((name) => [
    `total_${name}`,
    `total_${name}_oc`,
])

const PARTY = ["account_object_id", "account_object_code", "account_object_name"]

/** The header fields each checked voucher type must carry, beside `voucher_type`, `org_refid` and `reftype`. */
const REQUIRED: Readonly<Record<number, ReadonlyArray<string>>> = {
    20: [...PARTY, "branch_id", "refdate", "status", "detail"],
    13: ["org_refno", "branch_id", "is_sale_with_outward", "posted_date", "refdate", ...MONEY, "detail"],
    11: ["org_refno", ...PARTY, "inv_date"],
    5: ["org_refno", "branch_id", "refdate", "posted_date", "detail"],
    1: [
        "org_refno",
        "branch_id",
        "posted_date",
        "refdate",
        "reason_type_id",
        "exchange_rate",
        "total_amount",
        "total_amount_oc",
        "detail",
    ],
}

const STATUS_NAMES: Readonly<Record<number, string | undefined>> = {
    0: MISA_MESSAGES.vi["status.0"],
    1: MISA_MESSAGES.vi["status.1"],
    3: MISA_MESSAGES.vi["status.3"],
}

const statusName = (status: number): string => STATUS_NAMES[status] ?? ""

/** What the switches of the screen do to one request. */
interface Fate {
    /** The processing fails. */
    readonly fail: boolean
    /** The callback is lost. */
    readonly lost: boolean
}

/** What is wrong with a voucher, or an empty text. */
const faultOf = (voucher: MisaRecord): string => {
    if (typeof voucher.org_refid !== "string" || voucher.org_refid === "") return "org_refid is required."
    if (typeof voucher.voucher_type !== "number") return "voucher_type is required."
    if (typeof voucher.reftype !== "number") return "reftype is required."
    const missing = (REQUIRED[voucher.voucher_type] ?? []).filter((field) => voucher[field] === undefined)
    if (missing.length > 0) return `Missing: ${missing.join(", ")}.`
    if (voucher.detail !== undefined && !Array.isArray(voucher.detail)) return "detail must be a list."
    return Array.isArray(voucher.detail) && voucher.detail.length > MAX_LINES
        ? `detail holds at most ${MAX_LINES} lines.`
        : ""
}

/** Takes the queued vouchers into the list the accountant works from, and calls the app back. */
const take = (
    context: SimulationContext<MisaStore>,
    orgCompanyCode: string,
    vouchers: ReadonlyArray<MisaRecord>,
    { fail, lost }: Fate,
): void => {
    const results = vouchers.map((voucher): MisaResult => {
        const id = String(voucher.org_refid)
        const old = context.state.requests.find((request) => request.id === id)
        const request: MisaRequest = {
            id,
            orgRefNo: typeof voucher.org_refno === "string" ? voucher.org_refno : "",
            voucherType: Number(voucher.voucher_type),
            refType: Number(voucher.reftype),
            orgCompanyCode,
            voucher,
            status: fail ? 3 : 0,
            refNoFinance: "",
            errorCode: fail ? "Exception" : "",
            errorMessage: fail ? "The request could not be processed." : "",
            createdAt: old?.createdAt ?? context.now().toISOString(),
        }
        // booked meanwhile: what the accountant booked stays
        if (old?.status !== 1)
            context.state.requests = [...context.state.requests.filter((each) => each !== old), request].slice(
                -KEPT_REQUESTS,
            )
        return {
            org_refid: id,
            success: !fail,
            error_code: fail ? "Exception" : null,
            error_message: request.errorMessage,
            session_id: misaGuid("session", context.randomHex(16)),
            error_call_back_message: context.state.lastCallbackError,
            voucher_type: request.voucherType,
        }
    })
    sendCallback(context, MISA_CALLBACK_TYPES.save, orgCompanyCode, results, lost)
}

/** The fate of the request being taken now, which the switches of the screen set for one request. */
const fateOf = (state: MisaStore): Fate => {
    const fate = { fail: state.failNext, lost: state.loseNext }
    state.failNext = false
    state.loseNext = false
    return fate
}

const statusRow = (request: MisaRequest, clientId: string): object => ({
    org_refid: request.id,
    status: request.status,
    status_name: statusName(request.status),
    error_message: request.errorMessage,
    refno_finance: request.refNoFinance,
    org_refno: request.orgRefNo,
    voucher_type: request.voucherType,
    reftype: request.refType,
    org_company_code: request.orgCompanyCode,
    app_id: clientId,
    created_date: misaTime(request.createdAt),
    error_code: request.errorCode,
})

/** Saving, deleting and asking after voucher requests. There is no call that reads booked vouchers. */
export const MISA_VOUCHER_ROUTES: ReadonlyArray<SimulationRoute<MisaStore>> = [
    misaRoute("POST", "save", misaSaveSchema, MISA_LIMITS.heavy, (body, context) => {
        const fault = body.voucher.map((voucher) => faultOf(voucher)).find((each) => each !== "")
        if (fault !== undefined) return misaBadParam(fault)
        const isBooked = body.voucher.some((voucher) =>
            context.state.requests.some((request) => request.id === voucher.org_refid && request.status === 1),
        )
        if (isBooked) return misaError("IsCreatedVoucher", "The voucher of this request was already made.")
        const fate = fateOf(context.state)
        context.after(MISA_PROCESSING_MS, (later) => take(later, body.org_company_code, body.voucher, fate))
        return misaOk("Request queued")
    }),
    misaRoute("DELETE", "delete", misaDeleteSchema, MISA_LIMITS.delete, (body, context) => {
        const found = body.voucher.map(({ org_refid }) =>
            context.state.requests.find((request) => request.id === org_refid),
        )
        if (found.includes(undefined)) return misaError("VoucherNotFound", "There is no request with this org_refid.")
        if (found.some((request) => request?.status === 1))
            return misaError("IsCreatedVoucher", "The voucher of this request was already made.")
        const { lost } = fateOf(context.state)
        context.after(MISA_PROCESSING_MS, (later) => {
            const ids = new Set(body.voucher.map((voucher) => voucher.org_refid))
            later.state.requests = later.state.requests.filter(
                (request) => request.status === 1 || !ids.has(request.id),
            )
            const results = body.voucher.map(({ org_refid, voucher_type }): MisaResult => ({
                org_refid,
                success: true,
                error_code: null,
                error_message: "",
                session_id: misaGuid("session", later.randomHex(16)),
                error_call_back_message: null,
                voucher_type,
            }))
            sendCallback(later, MISA_CALLBACK_TYPES.delete, body.org_company_code, results, lost)
        })
        return misaOk("Request queued")
    }),
    misaRoute("POST", "get_voucher_request_status", misaStatusSchema, MISA_LIMITS.heavy, (body, context) => {
        const clientId = context.settings.values.clientId ?? ""
        const rows = body.org_refid.flatMap((id) => context.state.requests.filter((request) => request.id === id))
        return misaOk(rows.map((request) => statusRow(request, clientId)))
    }),
]
