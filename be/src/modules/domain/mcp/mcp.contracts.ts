import type { McpCall, McpTool, McpToolAnnotations } from "@modules/integrations/mcp"
import type { ControlCaller, ControlShopService } from "@modules/platform/simulation"
import type { McpToolName } from "./mcp-key-scope.policy"
import type { McpInputSchema } from "./mcp.schema"

type ShopInput = Parameters<ControlShopService["create"]>[0]

/** Makes one tool out of its words, its input and its work. */
export type McpToolOf = <Input>(
    name: McpToolName,
    title: string,
    description: string,
    inputSchema: McpInputSchema<Input>,
    hints: McpToolAnnotations,
    run: (input: Input) => Promise<unknown>,
) => McpTool

/** One request to the MCP door. */
export interface McpRequest extends McpCall {
    /** The access key that calls and the person it is of; it is kept to the shops it made. */
    readonly caller: ControlCaller
    /** The `Accept-Language` header, for the words of a refusal. */
    readonly language: string | undefined
}

/** Which shop a call is about; the first shop when absent. */
export interface McpShopChoice {
    /** The id of a shop. */
    readonly shop?: string | undefined
    /** The id of a bank account, at SePay. */
    readonly account?: string | undefined
}

/** One shop, or the first. */
export interface McpOptionalShopInput {
    /** The id of a shop. */
    readonly shop?: string | undefined
}

/** One vendor, as one shop is connected there. */
export interface McpVendorInput extends McpShopChoice {
    /** The vendor id. */
    readonly vendor: string
}

/** One vendor, or all of them. */
export interface McpOptionalVendorInput {
    /** The vendor id; every vendor when absent. */
    readonly vendor?: string | undefined
}

/** The input of `reset_data`. */
export interface McpResetInput extends McpOptionalVendorInput, McpOptionalShopInput {}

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
    /** Only one shop. */
    readonly shop?: string | undefined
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

/** The input of `create_shop`. */
export interface McpCreateShopInput extends ShopInput {
    /** The invented name, which every vendor shows. */
    readonly name: string
}

/** The input of `delete_shop`. */
export interface McpShopIdInput {
    /** The id of the shop. */
    readonly shop: string
}

/** The input of `update_shop`. */
export interface McpUpdateShopInput extends ShopInput, McpShopIdInput {}

/** The input of `load_world`. */
export interface McpLoadWorldInput {
    /** The file. */
    readonly world: Readonly<Record<string, unknown>>
    /** True only reads it. */
    readonly check?: boolean | undefined
}

/** What the key scope reads of a call that may name a shop. */
export interface McpAboutShop {
    /** The shop the call names. */
    readonly shop?: string | undefined
}

/** What the key scope reads of a call about a story's run. */
export interface McpAboutRun {
    /** The run the call names. */
    readonly run: string
}

/** What the key scope reads of a call about a delivery. */
export interface McpAboutDelivery {
    /** The delivery the call names. */
    readonly deliveryId: string
}
