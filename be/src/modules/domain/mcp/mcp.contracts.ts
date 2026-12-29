import type { McpCall } from "@modules/integrations/mcp"

/** One request to the MCP door. */
export interface McpRequest extends McpCall {
    /** The `Accept-Language` header, for the words of a refusal. */
    readonly language: string | undefined
}

/** One vendor. */
export interface McpVendorInput {
    /** The vendor id. */
    readonly vendor: string
}

/** One vendor, or all of them. */
export interface McpOptionalVendorInput {
    /** The vendor id; every vendor when absent. */
    readonly vendor?: string | undefined
}

/** The input of `set_webhook`. */
export interface McpWebhookInput extends McpVendorInput {
    /** Where the webhooks go. */
    readonly webhookUrl?: string | undefined
    /** Settings by field key. */
    readonly values?: Readonly<Record<string, string>> | undefined
}

/** The input of `run_action`. */
export interface McpRunActionInput extends McpVendorInput {
    /** The action name. */
    readonly action: string
    /** The action's input. */
    readonly input?: Readonly<Record<string, McpActionValue>> | undefined
}

/** A value of an action input. */
export type McpActionValue = string | number | boolean | ReadonlyArray<string>

/** The input of `set_mode`. */
export interface McpModeInput extends McpVendorInput {
    /** The behaviour. */
    readonly mode: "normal" | "duplicate" | "slow" | "error" | "expired"
    /** How many calls it lasts. */
    readonly times?: number | undefined
    /** Fail before or after the work. */
    readonly errorKind?: "before" | "after" | undefined
}

/** The input of `set_retry_speed`. */
export interface McpRetryInput extends McpVendorInput {
    /** The speed. */
    readonly speed: "real" | "fast"
}

/** The input of `read_log`. */
export interface McpLogInput {
    /** Only one vendor. */
    readonly vendor?: string | undefined
    /** Only lines after this sequence. */
    readonly after?: number | undefined
    /** Only lines whose target holds these words. */
    readonly q?: string | undefined
    /** True for only the failed lines. */
    readonly failed?: boolean | undefined
    /** At most this many. */
    readonly limit?: number | undefined
}

/** The input of `play_scenario`. */
export interface McpPlayInput {
    /** The story. */
    readonly scenario: string
    /** The shop it plays at. */
    readonly shop?: string | undefined
    /** Who plays the customer. */
    readonly profile?: string | undefined
    /** How fast the pauses pass. */
    readonly speed?: 1 | 3 | undefined
}

/** The input of `read_scenario_run` and `stop_scenario_run`. */
export interface McpRunInput {
    /** The run. */
    readonly run: string
}

/** The input of `replay_webhook`. */
export interface McpReplayInput {
    /** The delivery. */
    readonly deliveryId: string
}

/** The input of `move_clock`. */
export interface McpClockInput {
    /** Move forward by this much. */
    readonly forwardMs?: number | undefined
    /** Return to the real time. */
    readonly reset?: boolean | undefined
}

/** The input of `create_profile`. */
export interface McpProfileInput {
    /** The invented name. */
    readonly name: string
    /** The e-mail address. */
    readonly email?: string | undefined
    /** The phone number. */
    readonly phone?: string | undefined
    /** The avatar colour. */
    readonly color?: string | undefined
}
