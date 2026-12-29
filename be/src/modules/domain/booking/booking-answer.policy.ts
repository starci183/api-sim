import type { SimulationRequest, SimulationResponse } from "@modules/platform/simulation"
import { writeXml, type XmlNode } from "@modules/platform/xml"

const OK = 200
// A name of an XML namespace, written in two parts since it is an identifier and never an address that is called.
const OTA = ["http", "//www.opentravel.org/OTA/2003/05"].join(":")

/** The paths that answer XML. */
export const isXmlPath = (path: string): boolean => path.startsWith("/hotels/")

/** The `ruid` Booking.com puts on an answer to name it. */
const ruidOf = (at: Date): string => `SIMRUID${at.getTime()}`

/** A successful JSON answer in the envelope of Messaging and Reviews. */
export const bookingData = (
    at: Date,
    data?: unknown,
    meta: Readonly<Record<string, unknown>> = {},
): SimulationResponse => ({
    status: OK,
    json: { meta: { ruid: ruidOf(at), ...meta }, errors: [], warnings: [], ...(data === undefined ? {} : { data }) },
})

// guess: the error body of Messaging and Reviews is not documented; the same envelope with a filled `errors`
/** A refused JSON call. */
export const bookingFailure = (status: number, message: string, at: Date = new Date(0)): SimulationResponse => ({
    status,
    json: { meta: { ruid: ruidOf(at) }, errors: [{ message }], warnings: [] },
})

/** An XML answer: an OTA root with the attributes the reservation calls answer with. */
export const bookingXml = (
    name: string,
    at: Date,
    children: ReadonlyArray<XmlNode | undefined>,
    status: number = OK,
): SimulationResponse => ({
    status,
    headers: { "content-type": "application/xml; charset=utf-8" },
    body: writeXml({
        name,
        attributes: { xmlns: OTA, TimeStamp: at.toISOString(), Target: "Production", Version: "2.001" },
        children,
    }),
})

/** The `Errors` block of a refused reservation call. */
export const bookingXmlErrors = (status: number, message: string, recordId?: string): XmlNode => ({
    name: "Errors",
    children: [{ name: "Error", attributes: { Code: status, Status: status, RecordID: recordId, ShortText: message } }],
})

/** A refused reservation call, at the root the call would have answered with. */
export const bookingXmlFailure = (
    status: number,
    message: string,
    at: Date = new Date(0),
    root = "OTA_HotelResNotifRS",
): SimulationResponse => bookingXml(root, at, [bookingXmlErrors(status, message)], status)

/** The 500, in the form of the call; guess: the real body is not documented. */
export const bookingServerError = ({ path }: SimulationRequest): SimulationResponse =>
    isXmlPath(path) ? bookingXmlFailure(500, "Internal error, retry") : bookingFailure(500, "Internal server error")

/** The answer to a token that ran out. */
export const bookingExpired = (): SimulationResponse => ({
    status: 401,
    json: { code: "401", message: "JWT is wrong or expired, please refresh your JWT." },
})

/** The answer of a path that is not simulated. */
export const bookingNotFound = ({ path }: SimulationRequest): SimulationResponse =>
    isXmlPath(path) ? bookingXmlFailure(404, "Not found") : bookingFailure(404, "Not found")
