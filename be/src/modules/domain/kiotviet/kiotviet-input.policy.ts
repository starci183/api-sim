import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import { KiotvietError, KiotvietErrorCode } from "./errors/kiotviet.error"
import { kiotvietError, kiotvietMissing } from "./kiotviet-answer.policy"
import type { KiotVietReader } from "./kiotviet.schema"

/** A body as its schema reads it, or the answer that refuses it. */
export type KiotVietBody<T> = { readonly body: T } | { readonly refusal: SimulationResponse }

/** A text read as JSON: the value, or what stopped the read. */
const attempt = (text: string) => {
    try {
        const value: unknown = JSON.parse(text)
        return { value, error: null }
    } catch (error) {
        return { value: null, error }
    }
}

/** Reads the JSON body of an API write. */
export const kiotvietBody = <T>({ rawBody }: SimulationRequest, schema: KiotVietReader<T>): KiotVietBody<T> => {
    const { value, error } = attempt(rawBody.toString("utf8"))
    if (error) return { refusal: kiotvietError(400, "The body is not JSON") }
    const result = schema.safeParse(value)
    if (result.success) return { body: result.data }
    const wrong = result.error.issues.map((issue) => issue.path.join(".") || "body").join(", ")
    return { refusal: kiotvietError(400, `Invalid value: ${wrong}`) }
}

/** Reads the body of a write and does it, or answers the refusal. */
export const kiotvietWrite = <Body>(
    request: SimulationRequest,
    schema: KiotVietReader<Body>,
    work: (body: Body) => SimulationResponse,
): SimulationResponse => {
    const read = kiotvietBody(request, schema)
    return "refusal" in read ? read.refusal : work(read.body)
}

/** The refusal of an action, with the sentence a person reads. */
export const kiotvietRefused = (
    message: string,
    code: KiotvietErrorCode = KiotvietErrorCode.InputInvalid,
): KiotvietError => new KiotvietError({ code, params: { message } })

/** The body of an action; a wrong one is refused with the shape to send. */
export const kiotvietInput = <T>(input: unknown, schema: KiotVietReader<T>, shape: string): T => {
    const { success, data } = schema.safeParse(input)
    if (!success) throw kiotvietRefused(`Send ${shape}.`)
    return data
}

/** A thing an app changes: what it found, what to call it when it is not there, and how its body reads. */
export interface KiotVietTarget<Thing, Body> {
    /** The thing the path names, when there is one. */
    readonly thing: Thing | undefined
    /** How the refusal names it. */
    readonly what: string
    /** How the body of the change reads. */
    readonly schema: KiotVietReader<Body>
}

/** Changes the thing the path names, which must be there, by the body of the request. */
export const kiotvietChange = <Thing, Body>(
    request: SimulationRequest,
    { thing, what, schema }: KiotVietTarget<Thing, Body>,
    work: (thing: Thing, body: Body) => SimulationResponse,
): SimulationResponse => {
    if (!thing) return kiotvietMissing(what)
    return kiotvietWrite(request, schema, (body) => work(thing, body))
}
