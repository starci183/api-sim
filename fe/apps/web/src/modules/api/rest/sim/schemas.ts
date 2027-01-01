import { z } from "zod"
import type {
    SimulationClock,
    SimulationLogPage,
    SimulationProfile,
    SimulationVendorSummary,
    SimulationVendorView,
    SimulationViewer,
} from "@/modules/types"

const mode = z.enum(["normal", "duplicate", "slow", "error", "expired"])
const failure = z.enum(["status", "body", "timeout", "connection", "refused"])
const headers = z.record(z.string(), z.string())
const modeSetting = z.object({ mode, errorKind: z.enum(["before", "after"]), remaining: z.number().nullable() })
const retrySpeed = z.enum(["real", "fast"])
const delivery = z.object({
    id: z.string(),
    vendor: z.string(),
    type: z.string(),
    url: z.string(),
    state: z.enum(["waiting", "sending", "delivered", "failed"]),
    attempts: z.array(
        z.object({
            number: z.number(),
            at: z.string(),
            status: z.number().nullable(),
            durationMs: z.number(),
            failure: failure.nullable(),
            responseBody: z.string(),
        }),
    ),
    nextAttemptAt: z.string().nullable(),
    scheduleIsPublished: z.boolean(),
    retriesLeft: z.number(),
})

const traits = {
    hasApi: z.boolean(),
    hasWebhook: z.boolean(),
    webhookBy: z.enum(["setting", "call"]).nullable(),
    accountForm: z
        .object({
            shows: z.array(z.string()),
            fields: z.array(
                z.object({
                    key: z.string(),
                    pattern: z.string(),
                    refusal: z.string(),
                    isIdentity: z.boolean(),
                    isSecret: z.boolean().default(false),
                }),
            ),
        })
        .nullable(),
}

/** One row of `GET /_sim/vendors`. */
export const vendorSummaries: z.ZodType<Array<SimulationVendorSummary>> = z.array(
    z.object({
        id: z.string(),
        title: z.string(),
        origin: z.string(),
        mode: modeSetting,
        retrySpeed,
        webhookUrl: z.string(),
        ...traits,
    }),
)

/** `GET /_sim/state/:vendor`. */
export const vendorView: z.ZodType<SimulationVendorView> = z.object({
    ...traits,
    id: z.string(),
    title: z.string(),
    origin: z.string(),
    shop: z.string(),
    accounts: z.array(z.string()),
    account: z.string(),
    mode: modeSetting,
    retrySpeed,
    settings: z.object({ webhookUrl: z.string(), values: headers }),
    fields: z.array(
        z.object({
            key: z.string(),
            kind: z.enum(["text", "secret", "choice", "toggle"]),
            choices: z.array(z.string()).optional(),
        }),
    ),
    state: z.unknown().optional(),
    deliveries: z.array(delivery),
})

/** `GET /_sim/log`. */
export const logPage: z.ZodType<SimulationLogPage> = z.object({
    entries: z.array(
        z.object({
            id: z.string(),
            sequence: z.number(),
            at: z.string(),
            vendor: z.string(),
            kind: z.enum(["api", "webhook", "control"]),
            method: z.string(),
            target: z.string(),
            status: z.number().nullable(),
            durationMs: z.number(),
            mode,
            requestHeaders: headers,
            requestBody: z.string(),
            responseHeaders: headers,
            responseBody: z.string(),
            signedText: z.string().nullable(),
            deliveryId: z.string().nullable(),
            failure: failure.nullable(),
        }),
    ),
    last: z.number(),
    run: z.string().optional(),
})

/** One profile. */
export const profile: z.ZodType<SimulationProfile> = z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    phone: z.string(),
    color: z.string(),
    ownerId: z.string().optional(),
})

/** What the reader may do. */
export const viewer: z.ZodType<SimulationViewer> = z.object({
    id: z.string(),
    isOperator: z.boolean(),
    isShared: z.boolean(),
})

/** The simulated clock. */
export const clock: z.ZodType<SimulationClock> = z.object({ now: z.string(), offsetMs: z.number() })
