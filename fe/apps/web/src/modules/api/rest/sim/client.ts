import axios from "axios"
import type { z } from "zod"
import { authClient } from "@/modules/auth"
import { NO_ANSWER } from "@/modules/config"
import { readerToken } from "@/modules/reader"

/** A refused or unanswered call of the control API, with the server's own code and sentence. */
export class SimulationApiError extends Error {
    readonly code: string

    /** Keeps the server's code beside its sentence. */
    constructor(code: string, message: string) {
        super(message)
        this.name = "SimulationApiError"
        this.code = code
    }
}

/** What one call of the control API sends, and the shape its answer must have. */
export interface SimulationCall<Answer> {
    readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    /** The path below `/_sim`, query included; or the absolute address of another door of the api. */
    readonly path: string
    readonly answer: z.ZodType<Answer>
    readonly body?: unknown
    /** The door is open to everyone and reads no session, so none is asked for. */
    readonly isPublic?: boolean
    /** Set for a call that answers only after webhooks had their answer; else the wait of an ordinary call. */
    readonly timeoutMs?: number
}

/** How long an ordinary control call may wait; the slow mode delays the vendors, never this API. */
const TIMEOUT_MS = 20_000

/** The body of a refusal. */
interface ProblemBody {
    readonly code: unknown
    readonly message: unknown
}

const isProblem = (value: unknown): value is ProblemBody =>
    typeof value === "object" && value !== null && "code" in value && "message" in value

/** The one axios instance of the control API, on this origin; every status is read below. */
const http = axios.create({ baseURL: "/_sim", timeout: TIMEOUT_MS, validateStatus: () => true })

/** Sends one call, with the reader's access token when there is one. */
const send = async (call: SimulationCall<unknown>, token: string | undefined) => {
    const request = {
        method: call.method,
        url: call.path,
        ...(call.timeoutMs === undefined ? {} : { timeout: call.timeoutMs }),
        ...(token === undefined ? {} : { headers: { Authorization: `Bearer ${token}` } }),
        ...(call.body === undefined ? {} : { data: call.body }),
    }
    try {
        return await http.request<unknown>(request)
    } catch {
        // every status is an answer, so only a lost connection or a wait that ran out comes here
        throw new SimulationApiError(NO_ANSWER, "")
    }
}

/**
 * Sends the call as the signed-in reader. A 401 renews the access token once and sends again; a second 401 ends the
 * session, and the access gate then leads to the sign-in page, keeping the address to come back to.
 */
const sendAsReader = async (call: SimulationCall<unknown>) => {
    const token = await readerToken()
    const response = await send(call, token)
    if (response.status !== 401 || token === undefined) return response
    const renewed = await authClient.refreshAccessToken()
    const second = renewed === undefined ? response : await send(call, renewed)
    if (second.status === 401) await authClient.signOut()
    return second
}

/**
 * Calls the control API on this origin and answers its validated JSON, or throws {@link SimulationApiError}. A 401 or
 * 403 is a refusal: no valid session, or a `Host` the web does not know.
 */
export const callSimulation = async <Answer>(call: SimulationCall<Answer>): Promise<Answer> => {
    const response = await (call.isPublic === true ? send(call, undefined) : sendAsReader(call))
    if (response.status === 401 || response.status === 403) {
        const refusal = { ok: false, kind: "refused" } as const
        throw new SimulationApiError(refusal.kind, String(response.status))
    }
    const value: unknown = response.data === "" ? null : response.data
    if (response.status >= 200 && response.status < 300) return call.answer.parse(value)
    if (isProblem(value)) throw new SimulationApiError(String(value.code), String(value.message))
    // a server error without the API's own body is the forwarding server speaking: the API itself did not answer
    const isForwarderAlone = response.status >= 500
    throw new SimulationApiError(
        isForwarderAlone ? NO_ANSWER : `http_${response.status}`,
        isForwarderAlone ? "" : String(response.status),
    )
}
