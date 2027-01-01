/**
 * The MCP server over the whole simulator, as the api app runs it: every vendor on a free port, the real tools and the real
 * protocol. A spec compiles the testing module over `mcpProviders()` and talks to the server with `mcpClient`.
 */
import type { INestApplicationContext, Provider } from "@nestjs/common"
import { mock } from "@starci/jest-preset"
import { simulationProviders, startModule } from "./simulation-harness.builder"
import { CROSS_VENDOR_SCENARIOS } from "@modules/domain/cross-vendor-scenarios"
import { GOOGLE_SCENARIOS, GOOGLE_VENDOR } from "@modules/domain/google"
import { BOOKING_SCENARIOS, BOOKING_VENDOR } from "@modules/domain/booking"
import { McpModule, McpService } from "@modules/domain/mcp"
import { META_SCENARIOS, META_VENDOR } from "@modules/domain/meta"
import { ScenariosModule, type ScenarioBook } from "@modules/domain/scenarios"
import { AGODA_SCENARIOS, AGODA_VENDOR } from "@modules/domain/agoda"
import { EXPEDIA_SCENARIOS, EXPEDIA_VENDOR } from "@modules/domain/expedia"
import { MISA_SCENARIOS, MISA_VENDOR } from "@modules/domain/misa"
import { SEPAY_SCENARIOS, SEPAY_VENDOR } from "@modules/domain/sepay"
import { TELEGRAM_SCENARIOS, TELEGRAM_VENDOR } from "@modules/domain/telegram"
import { TIKTOK_SCENARIOS, TIKTOK_VENDOR } from "@modules/domain/tiktok"
import { TRAVELOKA_SCENARIOS, TRAVELOKA_VENDOR } from "@modules/domain/traveloka"
import { TRIP_SCENARIOS, TRIP_VENDOR } from "@modules/domain/trip"
import { KIOTVIET_SCENARIOS, KIOTVIET_VENDOR } from "@modules/domain/kiotviet"
import { HARAVAN_SCENARIOS, HARAVAN_VENDOR } from "@modules/domain/haravan"
import { SAPO_SCENARIOS, SAPO_VENDOR } from "@modules/domain/sapo"
import { ZALO_SCENARIOS, ZALO_VENDOR } from "@modules/domain/zalo"
import { McpServerModule, type McpResponseSink } from "@modules/integrations/mcp"
import { ERRORS_SERVICE, type ErrorsService } from "@modules/platform/errors"
import { REQUEST_LOCALE, type RequestLocale } from "@modules/platform/i18n"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { OPERATOR } from "./simulation.builder"

/** Every vendor of the app. */
export const MCP_VENDORS: ReadonlyArray<SimulationVendor> = [
    SEPAY_VENDOR,
    META_VENDOR,
    GOOGLE_VENDOR,
    TIKTOK_VENDOR,
    ZALO_VENDOR,
    TELEGRAM_VENDOR,
    KIOTVIET_VENDOR,
    HARAVAN_VENDOR,
    SAPO_VENDOR,
    AGODA_VENDOR,
    EXPEDIA_VENDOR,
    MISA_VENDOR,
    TRIP_VENDOR,
    TRAVELOKA_VENDOR,
    BOOKING_VENDOR,
]

/** The demo stories of each. */
const MCP_BOOKS: ReadonlyArray<ScenarioBook> = [
    SEPAY_SCENARIOS,
    META_SCENARIOS,
    GOOGLE_SCENARIOS,
    TIKTOK_SCENARIOS,
    ZALO_SCENARIOS,
    TELEGRAM_SCENARIOS,
    AGODA_SCENARIOS,
    EXPEDIA_SCENARIOS,
    MISA_SCENARIOS,
    BOOKING_SCENARIOS,
    TRIP_SCENARIOS,
    TRAVELOKA_SCENARIOS,
    KIOTVIET_SCENARIOS,
    HARAVAN_SCENARIOS,
    SAPO_SCENARIOS,
    CROSS_VENDOR_SCENARIOS,
]

/** A refusal as a tool answers it. */
export interface McpRefusal {
    readonly code: string
    readonly message: string
}

/** What one JSON-RPC call answered. */
export interface McpRpcAnswer {
    readonly status: number
    readonly result: Readonly<Record<string, unknown>>
}

/** What one tool call answered. */
export interface McpCallAnswer {
    readonly isError: boolean
    readonly text: string
    /** The text read as JSON. */
    readonly json: unknown
}

/** The errors service of the specs: a refusal is said as its code. */
const errorsOfSpecs = (): ErrorsService => {
    const errors = mock<ErrorsService>()
    errors.describe.mockImplementation((error) => ({
        code: codeOf(error),
        kind: "internal",
        status: 500,
        params: {},
    }))
    errors.text.mockImplementation((code) => `words of ${code}`)
    return errors
}

const codeOf = (error: unknown): string =>
    typeof error === "object" && error !== null && "code" in error ? String(error.code) : "ERRORS_INTERNAL"

const localeOfSpecs = (): RequestLocale => {
    const locale = mock<RequestLocale>()
    locale.of.mockReturnValue("en")
    return locale
}

/** The providers of the engine with every vendor, or those given, and of the MCP server over it. */
export const mcpProviders = (vendors: ReadonlyArray<SimulationVendor> = MCP_VENDORS): Array<Provider> => [
    ...simulationProviders(SEPAY_VENDOR, { vendors }),
    ...(McpServerModule.register({}).providers ?? []),
    ...(McpModule.register({}).providers ?? []),
    ...(ScenariosModule.register({ books: MCP_BOOKS }).providers ?? []),
    { provide: ERRORS_SERVICE, useFactory: errorsOfSpecs },
    { provide: REQUEST_LOCALE, useFactory: localeOfSpecs },
]

/** The JSON a text holds, or undefined. */
const parsed = async (text: string): Promise<unknown> => {
    const [read] = await Promise.allSettled([new Response(text).json()])
    const value: unknown = read.status === "fulfilled" ? read.value : undefined
    return value
}

const recordOf = (value: unknown): Readonly<Record<string, unknown>> =>
    typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value)) : {}

const textOf = (result: Readonly<Record<string, unknown>>): string => {
    const content: unknown = Array.isArray(result.content) ? result.content[0] : undefined
    const { text } = recordOf(content)
    return typeof text === "string" ? text : ""
}

/** A client of the server, talking to the service as the door does. */
export interface McpClient {
    readonly service: McpService
    post(method: string, params: object): Promise<McpRpcAnswer>
    call(name: string, args: object): Promise<McpCallAnswer>
    /** Sends a method without a body, answering the status written. */
    send(method: string): Promise<number>
}

/** A response that keeps what is written to it. */
const keeping = () => {
    const written = { status: 0, body: "" }
    const response: McpResponseSink = {
        status: (code) => (written.status = code),
        setHeader: () => undefined,
        send: (body) => (written.body = body),
    }
    return { written, response }
}

/** A client of the server of a module compiled over `mcpProviders`, after its ports started. */
export const mcpClient = async (moduleRef: INestApplicationContext): Promise<McpClient> => {
    await startModule(moduleRef)
    const service = moduleRef.get(McpService)
    const post = async (method: string, params: object): Promise<McpRpcAnswer> => {
        const { written, response } = keeping()
        await service.serve({
            method: "POST",
            headers: { accept: "application/json, text/event-stream", "content-type": "application/json" },
            body: { jsonrpc: "2.0", id: 1, method, params },
            caller: OPERATOR,
            language: "en",
            response,
        })
        return { status: written.status, result: recordOf(recordOf(await parsed(written.body)).result) }
    }
    const send = async (method: string): Promise<number> => {
        const { written, response } = keeping()
        await service.serve({ method, headers: {}, body: undefined, caller: OPERATOR, language: undefined, response })
        return written.status
    }
    const call = async (name: string, args: object): Promise<McpCallAnswer> => {
        const { result } = await post("tools/call", { name, arguments: args })
        const text = textOf(result)
        return { isError: result.isError === true, text, json: await parsed(text) }
    }
    return { service, post, call, send }
}

/** The values a `x-sim-source` path reaches, or undefined when a step of it is missing. */
export const reachedBy = (root: unknown, path: string): Array<unknown> | undefined => {
    let found: Array<unknown> = [root]
    for (const step of path.split(".")) {
        const next = found.map((one) => recordOf(one)[step])
        if (next.includes(undefined)) return undefined
        found = next.flat()
    }
    return found
}

/** Every `x-sim-source` of a JSON Schema. */
export const simSourcesOf = (schema: unknown): Array<string> => {
    if (typeof schema !== "object" || schema === null) return []
    return Object.entries(schema).flatMap(([key, value]) =>
        key === "x-sim-source" ? [String(value)] : simSourcesOf(value),
    )
}
