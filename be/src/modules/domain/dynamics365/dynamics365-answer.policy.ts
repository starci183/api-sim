import type { SimulationResponse } from "@modules/platform/simulation-vendor"
import { Dynamics365Error, Dynamics365ErrorCode } from "./errors/dynamics365.error"

/** The header every answer of the Web API carries. */
export const ODATA_HEADERS = { "odata-version": "4.0" }

/** The Dataverse error codes the simulator answers with. */
export const DYNAMICS_CODE = {
    argument: "0x80040203",
    query: "0x80060888",
    tooLong: "0x80044331",
    noAttribute: "0x80041103",
    tooManyConditions: "0x8004430C",
    notFound: "0x80040217",
    mismatch: "0x80060882",
    duplicate: "0x80040237",
    expiredStamp: "0x80044352",
    unexpected: "0x80040216",
}

/** How the message of every 501 starts. */
export const NOT_SIMULATED_START = "api-sim does not simulate:"

/** A refused call in Dataverse's shape. */
export const dynamicsError = (status: number, code: string, message: string): SimulationResponse => ({
    status,
    headers: ODATA_HEADERS,
    json: { error: { code, message } },
})

/** The refusal of a call, thrown from wherever the call is read and answered by the route. */
export const refusal = (status: number, code: string, message: string): Dynamics365Error =>
    new Dynamics365Error({ code: Dynamics365ErrorCode.Refused, params: { status, odataCode: code, message } })

/** A 400 Dataverse itself would answer. */
export const badRequest = (message: string, code: string = DYNAMICS_CODE.query): Dynamics365Error =>
    refusal(400, code, message)

/** A 501: the real Dataverse takes this, the simulator does not, and it never answers something else in its place. */
export const notSimulated = (what: string): Dynamics365Error => refusal(501, "", `${NOT_SIMULATED_START} ${what}.`)

/** A record that is not there. */
export const missing = (entity: string, id: string): Dynamics365Error =>
    refusal(404, DYNAMICS_CODE.notFound, `${entity} With Id = ${id} Does Not Exist`)

/** Whether a thrown value is the refusal of a call, which has an answer of its own. */
export const isRefusal = (error: unknown): error is Dynamics365Error =>
    error instanceof Dynamics365Error && error.code === Dynamics365ErrorCode.Refused

/** The answer of a refusal. */
export const answerOfRefusal = ({ params }: Dynamics365Error): SimulationResponse =>
    dynamicsError(Number(params.status), String(params.odataCode), String(params.message))

/** The 500. */
export const dynamicsServerError = (): SimulationResponse =>
    dynamicsError(500, DYNAMICS_CODE.unexpected, "An unexpected error occurred.")

/** The answer to a missing, unknown or expired bearer token. */
export const dynamicsUnauthorized = (): SimulationResponse => ({
    status: 401,
    headers: { ...ODATA_HEADERS, "www-authenticate": "Bearer" },
    json: { error: { code: "0x80040220", message: "The access token is missing, unknown or expired." } },
})

/** The answer to a path that is nothing of the Web API or of the token door. */
export const dynamicsNotFound = (): SimulationResponse => dynamicsError(404, "", "Resource not found for the segment.")
