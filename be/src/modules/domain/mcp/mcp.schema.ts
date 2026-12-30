import { z } from "zod"
import type {
    McpClockInput,
    McpLogInput,
    McpModeInput,
    McpOptionalShopInput,
    McpOptionalVendorInput,
    McpPlayInput,
    McpProfileInput,
    McpReplayInput,
    McpResetInput,
    McpRetryInput,
    McpRunActionInput,
    McpRunInput,
    McpVendorInput,
    McpWebhookInput,
} from "./mcp.contracts"

/** The schema of a tool's input, every field described. */
export type McpInputSchema<Input> = z.ZodType<Input>

/** The inputs of the MCP tools. The bounds are those of the control API's own request bodies; the rules stay in the services. */

const ID_MAX = 60
const NAME_MAX = 200
const URL_MAX = 2048
const ACTION_MAX = 100
const DELIVERY_MAX = 200
const TIMES_MAX = 1000
const FORWARD_MAX_MS = 31_622_400_000
const LOG_LIMIT_MAX = 100
const LOG_SEARCH_MAX = 200
const ENTRIES_MAX = 100
/** Room for a picture as a data URL; each action bounds its own fields further. */
const VALUE_MAX = 1_500_000

/** A value of an action input: a text, a number, a yes or no, or a list of texts. */
const actionValue = z.union([
    z.string().max(VALUE_MAX),
    z.number(),
    z.boolean(),
    z.array(z.string().max(VALUE_MAX)).max(ENTRIES_MAX),
])

const vendor = z.string().max(ID_MAX).meta({
    description:
        "The vendor id: sepay, meta, google, tiktok, zalo, telegram, dynamics365, booking, agoda, expedia, trip, traveloka, misa, kiotviet, haravan or sapo.",
})

/** Which shop a call is about. */
const shopChoice = z.strictObject({
    shop: z.string().max(ID_MAX).optional().meta({
        description: "A shop id from list_shops; the first shop when absent.",
    }),
    account: z.string().max(ID_MAX).optional().meta({
        description: "At SePay, the id of one of the shop's bank accounts; the first connection when absent.",
    }),
})

/** An id that may be left out. */
const optionalId: z.ZodType<string | undefined> = z.string().max(ID_MAX).optional()

/** No input. */
export const mcpNoInput: z.ZodType<Record<string, never>> = z.strictObject({})

/** One vendor. */
export const mcpVendorInput: z.ZodType<McpVendorInput> = z.strictObject({ vendor, ...shopChoice.shape })

/** One vendor or all. */
export const mcpOptionalVendorInput: z.ZodType<McpOptionalVendorInput> = z.strictObject({
    vendor: z.string().max(ID_MAX).optional().meta({ description: "One vendor id; every vendor when absent." }),
})

/** One shop, or the first. */
export const mcpOptionalShopInput: z.ZodType<McpOptionalShopInput> = z.strictObject({ shop: shopChoice.shape.shop })

/** The input of `reset_data`. */
export const mcpResetInput: z.ZodType<McpResetInput> = z.strictObject({
    vendor: z.string().max(ID_MAX).optional().meta({
        description: "Only this vendor: at the shop named, else at the first shop.",
    }),
    shop: z.string().max(ID_MAX).optional().meta({
        description: "Only this shop, at every vendor when no vendor is named.",
    }),
})

/** The input of `set_webhook`. */
export const mcpWebhookInput: z.ZodType<McpWebhookInput> = z.strictObject({
    vendor,
    ...shopChoice.shape,
    webhookUrl: z
        .string()
        .max(URL_MAX)
        .optional()
        .meta({ description: "Where this vendor's webhooks go; empty text clears it; unchanged when absent." }),
    values: z
        .record(z.string().max(ID_MAX), z.string().max(URL_MAX))
        .refine((entries) => Object.keys(entries).length <= ENTRIES_MAX)
        .optional()
        .meta({ description: "Settings by field key, as get_vendor lists them in `fields`; every value is a text." }),
})

/** The input of `run_action`. */
export const mcpRunActionInput: z.ZodType<McpRunActionInput> = z.strictObject({
    vendor,
    ...shopChoice.shape,
    action: z.string().max(ACTION_MAX).meta({ description: "An action name from list_actions." }),
    input: z
        .record(z.string().max(ID_MAX), actionValue)
        .refine((entries) => Object.keys(entries).length <= ENTRIES_MAX)
        .optional()
        .meta({ description: "The action's input object, as the `input` schema of list_actions says." }),
})

/** The input of `set_mode`. */
export const mcpModeInput: z.ZodType<McpModeInput> = z.strictObject({
    vendor,
    ...shopChoice.shape,
    mode: z
        .enum(["normal", "duplicate", "slow", "error", "expired"])
        .meta({ description: "How the vendor behaves from now on." }),
    times: z
        .number()
        .int()
        .min(1)
        .max(TIMES_MAX)
        .optional()
        .meta({ description: "How many calls the mode lasts; until changed when absent." }),
    errorKind: z
        .enum(["before", "after"])
        .optional()
        .meta({ description: "In mode error: fail before the work (default) or after it." }),
})

/** The input of `set_retry_speed`. */
export const mcpRetryInput: z.ZodType<McpRetryInput> = z.strictObject({
    vendor,
    ...shopChoice.shape,
    speed: z.enum(["real", "fast"]).meta({ description: "The vendor's own retry schedule, or sixty times faster." }),
})

/** The input of `read_log`. */
export const mcpLogInput: z.ZodType<McpLogInput> = z.strictObject({
    vendor: z.string().max(ID_MAX).optional().meta({ description: "Only lines of one vendor." }),
    shop: z.string().max(ID_MAX).optional().meta({ description: "Only lines of one shop, numbered by themselves." }),
    after: z
        .number()
        .int()
        .min(0)
        .max(Number.MAX_SAFE_INTEGER)
        .optional()
        .meta({ description: "Only lines after this sequence, oldest first; the newest lines when absent." }),
    q: z
        .string()
        .max(LOG_SEARCH_MAX)
        .optional()
        .meta({ description: "Only lines whose target holds these words, taken literally; case and accents ignored." }),
    failed: z
        .boolean()
        .optional()
        .meta({ description: "True for only failed lines: a named failure, no answer, or a status of 400 or more." }),
    limit: z
        .number()
        .int()
        .min(1)
        .max(LOG_LIMIT_MAX)
        .optional()
        .meta({ description: "At most this many lines.", default: 20 }),
})

/** The input of `list_scenarios`. */
export const mcpScenariosInput: z.ZodType<McpOptionalVendorInput> = z.strictObject({
    vendor: optionalId.meta({
        description: "One vendor id, or across for the stories over several vendors; all when absent.",
    }),
})

/** The input of `play_scenario`. */
export const mcpPlayInput: z.ZodType<McpPlayInput> = z.strictObject({
    scenario: z.string().max(ID_MAX).meta({ description: "A story id from list_scenarios." }),
    shop: optionalId.meta({ description: "The shop it plays at; the first when absent." }),
    profile: optionalId.meta({
        description: "Who plays the customer, from list_profiles; the story's own person when absent.",
    }),
    speed: z
        .union([z.literal(1), z.literal(3)])
        .optional()
        .meta({ description: "1 for pauses as between people, 3 for three times as fast.", default: 1 }),
})

/** The input of `read_scenario_run` and `stop_scenario_run`. */
export const mcpRunInput: z.ZodType<McpRunInput> = z.strictObject({
    run: z.string().max(ID_MAX).meta({ description: "The run, as play_scenario answered its id." }),
})

/** The input of `replay_webhook`. */
export const mcpReplayInput: z.ZodType<McpReplayInput> = z.strictObject({
    deliveryId: z.string().max(DELIVERY_MAX).meta({ description: "The delivery, as an action or the log names it." }),
})

/** The input of `move_clock`. */
export const mcpClockInput: z.ZodType<McpClockInput> = z.strictObject({
    forwardMs: z
        .number()
        .int()
        .min(0)
        .max(FORWARD_MAX_MS)
        .optional()
        .meta({ description: "Move the simulated clock forward by this many milliseconds; not with reset." }),
    reset: z.boolean().optional().meta({ description: "True returns to the real time; not with forwardMs." }),
})

/** The input of `create_profile`. */
export const mcpProfileInput: z.ZodType<McpProfileInput> = z.strictObject({
    name: z.string().max(NAME_MAX).meta({ description: "An invented name, 1 to 60 characters." }),
    email: z
        .string()
        .max(NAME_MAX)
        .optional()
        .meta({ description: "Only the part before @ is kept; the domain is example.test." }),
    phone: z.string().max(NAME_MAX).optional().meta({ description: "An invented Vietnamese number." }),
    color: z.string().max(NAME_MAX).optional().meta({ description: "The avatar colour." }),
})
