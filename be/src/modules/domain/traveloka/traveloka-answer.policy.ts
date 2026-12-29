import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import { readXml, type XmlNode } from "@modules/platform/xml"
import { leaf, node, otaDocument } from "./traveloka-node.policy"

const XML_HEADERS = { "content-type": "application/xml; charset=utf-8" }

/** One refusal in Traveloka's own codes. */
export interface TravelokaFault {
    /** `Type` of the error element. */
    readonly type: string
    /** `Code` of the error element. */
    readonly code: string
    /** The words. */
    readonly text: string
}

/** The name of the answer to a request and the token it must echo. */
export interface TravelokaEcho {
    /** The root name of the answer. */
    readonly name: string
    /** The `EchoToken` to send back, empty when the call had none. */
    readonly token: string
    /** The namespace of the call, sent back as it came; empty when it named none. */
    readonly namespace: string
}

/** What the answer to this call is named and echoes; `OTA_ErrorRS` when the body is no document. */
export const echoOf = (request: SimulationRequest): TravelokaEcho => {
    const read = readXml(request.rawBody)
    if (!read.ok) return { name: "OTA_ErrorRS", token: "", namespace: "" }
    const { EchoToken: token = "", xmlns: namespace = "" } = read.root.attributes
    return { name: read.root.name.replace(/RQ$/, "RS"), token, namespace }
}

const answer = (echo: TravelokaEcho, status: number, children: ReadonlyArray<XmlNode>): SimulationResponse => ({
    status,
    headers: XML_HEADERS,
    body: otaDocument(
        echo.name,
        {
            ...(echo.namespace === "" ? {} : { xmlns: echo.namespace }),
            ...(echo.token === "" ? {} : { EchoToken: echo.token }),
        },
        children,
    ),
})

/** A successful answer, with what follows `<Success/>`. */
export const travelokaOk = (request: SimulationRequest, children: ReadonlyArray<XmlNode> = []): SimulationResponse =>
    answer(echoOf(request), 200, [node("Success"), ...children])

const errorsOf = ({ type, code, text }: TravelokaFault): XmlNode => ({
    name: "Errors",
    children: [{ ...leaf("Error", text), attributes: { Type: type, Code: code, ShortText: text } }],
})

/** A refused call; guess: HTTP statuses are not documented, so it is 200 unless the caller is unknown. */
export const travelokaRefusal = (request: SimulationRequest, fault: TravelokaFault, status = 200): SimulationResponse =>
    answer(echoOf(request), status, [errorsOf(fault)])

/** A caller with a wrong username or password. */
export const travelokaUnauthorized = (request: SimulationRequest): SimulationResponse =>
    travelokaRefusal(request, { type: "4", code: "175", text: "Invalid username or password" }, 401)

/** The 500, as the documented system error. */
export const travelokaServerError = (request: SimulationRequest): SimulationResponse =>
    travelokaRefusal(request, { type: "12", code: "448", text: "System error" }, 500)

/** The answer of a path that is not simulated. */
export const travelokaNotFound = (request: SimulationRequest): SimulationResponse =>
    travelokaRefusal(request, { type: "13", code: "320", text: "Unknown service" }, 404)
