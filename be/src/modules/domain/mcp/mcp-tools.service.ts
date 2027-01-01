import { Injectable } from "@nestjs/common"
import type { McpTool } from "@modules/integrations/mcp"
import { InjectScenariosService, type ScenariosService } from "@modules/domain/scenarios"
import { InjectErrorsService, type ErrorsService } from "@modules/platform/errors"
import { InjectRequestLocale, type RequestLocale } from "@modules/platform/i18n"
import {
    InjectControlActionService,
    InjectControlProfileService,
    InjectControlSetupService,
    InjectControlViewService,
    type ControlActionService,
    type ControlCaller,
    type ControlProfileService,
    type ControlSetupService,
    type ControlViewService,
    type SimulationVendorView,
} from "@modules/platform/simulation"
import { toolHints } from "./mcp-hints.policy"
import { McpKeyScopeService } from "./mcp-key-scope.service"
import { mcpResultText } from "./mcp-result.mapper"
import { McpShopToolsService } from "./mcp-shop-tools.service"
import type { McpShopChoice, McpToolOf } from "./mcp.contracts"
import {
    mcpClockInput,
    mcpLogInput,
    mcpModeInput,
    mcpNoInput,
    mcpOptionalShopInput,
    mcpOptionalVendorInput,
    mcpPlayInput,
    mcpProfileInput,
    mcpReplayInput,
    mcpResetInput,
    mcpRetryInput,
    mcpRunActionInput,
    mcpRunInput,
    mcpScenariosInput,
    mcpVendorInput,
    mcpWebhookInput,
} from "./mcp.schema"

const LOG_DEFAULT = 20

/** Which connection a call names. */
const connectionOf = ({ shop, account }: McpShopChoice): McpShopChoice => ({ shop, account })

/** The settings a change leaves, short enough to read back; the vendor's data is what get_vendor answers. */
const changed = (view: SimulationVendorView) => ({
    id: view.id,
    shop: view.shop,
    settings: view.settings,
    mode: view.mode,
    retrySpeed: view.retrySpeed,
})

@Injectable()
/** The tools of the MCP server: each is one call of the services the control API uses, so no rule is written twice. */
export class McpToolsService {
    constructor(
        @InjectControlViewService() private readonly view: ControlViewService,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
        @InjectControlActionService() private readonly actions: ControlActionService,
        @InjectControlProfileService() private readonly profiles: ControlProfileService,
        private readonly shops: McpShopToolsService,
        private readonly scope: McpKeyScopeService,
        @InjectScenariosService() private readonly scenarios: ScenariosService,
        @InjectErrorsService() private readonly errors: ErrorsService,
        @InjectRequestLocale() private readonly requestLocale: RequestLocale,
    ) {}

    /** Every tool, answering a refusal in the words of `language`; held to the shops of the access key that calls. */
    tools(language: string | undefined, caller: ControlCaller): ReadonlyArray<McpTool> {
        const tool: McpToolOf = (name, title, description, inputSchema, annotations, run) => ({
            name,
            title,
            description,
            inputSchema,
            annotations,
            run: async (input) => {
                try {
                    const asked = caller.accessKeyId === undefined ? input : await this.scope.admit(name, input, caller)
                    return { text: mcpResultText(await run(inputSchema.parse(asked))), isError: false }
                } catch (error) {
                    return { text: this.refusal(error, language), isError: true }
                }
            },
        })
        return [
            ...this.readTools(tool, caller),
            ...this.settingTools(tool),
            ...this.actTools(tool, caller),
            ...this.shops.tools(tool, caller),
            ...this.storyTools(tool, caller),
        ]
    }

    private refusal(error: unknown, language: string | undefined): string {
        const { code, params } = this.errors.describe(error)
        const locale = this.requestLocale.of(language)
        return mcpResultText({ code, message: this.errors.text(code, params, locale) })
    }

    private readTools(tool: McpToolOf, caller: ControlCaller): Array<McpTool> {
        return [
            tool(
                "list_vendors",
                "List vendors",
                "The simulated vendors: id, address of its API, mode, retry speed and webhook address, as one shop is connected there. Start here.",
                mcpOptionalShopInput,
                toolHints("read"),
                ({ shop }) => this.view.vendors(shop),
            ),
            tool(
                "get_vendor",
                "Read one vendor",
                "Everything about one vendor: settings and test keys, the setting fields, its invented data and its webhook deliveries. Long texts are cut.",
                mcpVendorInput,
                toolHints("read"),
                ({ vendor, ...choice }) => this.view.vendor(vendor, connectionOf(choice)),
            ),
            tool(
                "get_origins",
                "List addresses",
                "Which real vendor host each local address of the simulator stands in for.",
                mcpNoInput,
                toolHints("read"),
                () => this.view.originTable(),
            ),
            tool(
                "list_actions",
                "List actions",
                "The actions run_action takes: for each vendor, a summary, the JSON Schema of its input and one example input. Read it before run_action.",
                mcpOptionalVendorInput,
                toolHints("read"),
                ({ vendor }) => this.view.actions(vendor),
            ),
            tool(
                "read_log",
                "Read the log",
                "Lines of the log: calls your app made, webhooks sent to it and changes made here. Secrets are masked and long bodies cut. Pass `last` of the answer as `after` to read on, with the same `shop`.",
                mcpLogInput,
                toolHints("read"),
                ({ vendor, shop, after, q, failed, limit }) =>
                    this.view.lines({
                        ...(vendor === undefined ? {} : { vendor }),
                        ...(shop === undefined ? {} : { shop }),
                        ...(after === undefined ? {} : { after }),
                        ...(q === undefined ? {} : { q }),
                        ...(failed === undefined ? {} : { failed }),
                        limit: limit ?? LOG_DEFAULT,
                    }),
            ),
            tool(
                "read_clock",
                "Read the clock",
                "The simulated time and how far it stands from the real time.",
                mcpNoInput,
                toolHints("read"),
                () => this.setup.time(),
            ),
            tool(
                "list_profiles",
                "List profiles",
                "The invented people who act as customers and sign in at the vendors.",
                mcpNoInput,
                toolHints("read"),
                () => this.profiles.list(caller),
            ),
        ]
    }

    private settingTools(tool: McpToolOf): Array<McpTool> {
        return [
            tool(
                "set_webhook",
                "Set the webhook",
                "Sets where one vendor sends its webhooks, and its setting values such as test keys. A refused address changes nothing.",
                mcpWebhookInput,
                toolHints("set"),
                async ({ vendor, webhookUrl, values, ...choice }) =>
                    changed(
                        await this.setup.app(
                            vendor,
                            {
                                ...(webhookUrl === undefined ? {} : { webhookUrl }),
                                ...(values === undefined ? {} : { values }),
                            },
                            connectionOf(choice),
                        ),
                    ),
            ),
            tool(
                "run_action",
                "Run an action",
                "Does what a person does at a vendor, such as a customer transferring money or writing a message; the vendor then sends its webhooks. Answers the ids of the deliveries and what was made.",
                mcpRunActionInput,
                toolHints("act", true),
                ({ vendor, action, input, ...choice }) =>
                    this.actions.run(vendor, action, input ?? {}, connectionOf(choice)),
            ),
            tool(
                "set_mode",
                "Set the mode",
                "Makes one vendor duplicate webhooks, answer slowly or with errors, or expire its tokens; `normal` returns it.",
                mcpModeInput,
                toolHints("set"),
                async ({ vendor, mode, times, errorKind, ...choice }) =>
                    changed(
                        await this.setup.mode(
                            vendor,
                            {
                                mode,
                                ...(times === undefined ? {} : { times }),
                                ...(errorKind === undefined ? {} : { errorKind }),
                            },
                            connectionOf(choice),
                        ),
                    ),
            ),
            tool(
                "set_retry_speed",
                "Set the retry speed",
                "How fast failed webhooks of one vendor are sent again.",
                mcpRetryInput,
                toolHints("set"),
                async ({ vendor, speed, ...choice }) =>
                    changed(await this.setup.retrySpeed(vendor, speed, connectionOf(choice))),
            ),
        ]
    }

    private actTools(tool: McpToolOf, caller: ControlCaller): Array<McpTool> {
        return [
            tool(
                "replay_webhook",
                "Replay a webhook",
                "Sends one delivery again now.",
                mcpReplayInput,
                toolHints("act", true),
                ({ deliveryId }) => this.actions.replay(deliveryId),
            ),
            tool(
                "move_clock",
                "Move the clock",
                "Moves the simulated clock forward, running the retries that become due, or returns to the real time.",
                mcpClockInput,
                toolHints("act", true),
                ({ forwardMs, reset }) =>
                    this.setup.move({
                        ...(forwardMs === undefined ? {} : { forwardMs }),
                        ...(reset === undefined ? {} : { reset }),
                    }),
            ),
            tool(
                "create_profile",
                "Add a profile",
                "Adds an invented person. Never give a real name, address or number.",
                mcpProfileInput,
                toolHints("act"),
                ({ name, email, phone, color }) =>
                    this.profiles.create(
                        {
                            name,
                            ...(email === undefined ? {} : { email }),
                            ...(phone === undefined ? {} : { phone }),
                            ...(color === undefined ? {} : { color }),
                        },
                        caller,
                    ),
            ),
            tool(
                "reset_data",
                "Reset the data",
                "Throws away the data of one vendor, of one shop, or of everything with the profiles and the clock, back to the loaded world or the samples; keys stay. It is shared by everybody on this installation; ask before you call it.",
                mcpResetInput,
                toolHints("destroy"),
                ({ vendor, shop }) =>
                    this.setup.reset({
                        ...(vendor === undefined ? {} : { vendor }),
                        ...(shop === undefined ? {} : { shop }),
                    }),
            ),
        ]
    }

    private storyTools(tool: McpToolOf, caller: ControlCaller): Array<McpTool> {
        const isShown = (shop: string): boolean => this.scope.isOpenTo(shop, caller)
        return [
            tool(
                "list_scenarios",
                "List demo stories",
                "Ready-made stories of what happens at a vendor, such as a customer who asks and orders on Zalo or pays too little at SePay, with their steps.",
                mcpScenariosInput,
                toolHints("read"),
                ({ vendor }) => this.scenarios.list(vendor),
            ),
            tool(
                "play_scenario",
                "Play a demo story",
                "Plays a story step by step through the same actions a person has, so the app gets true webhooks, and answers the run at once. One story plays at a shop at a time.",
                mcpPlayInput,
                toolHints("act", true),
                (input) => this.scenarios.start(input),
            ),
            tool(
                "read_scenario_run",
                "Read a story's run",
                "How far a run is, and of each step whether it happened, whether the app answered in time and how long it took. Steps stand in the order of list_scenarios.",
                mcpRunInput,
                toolHints("read"),
                ({ run }) => this.scenarios.run(run, isShown),
            ),
            tool(
                "stop_scenario_run",
                "Stop a story's run",
                "Ends a run where it is. What it did at the vendor stays.",
                mcpRunInput,
                toolHints("set"),
                ({ run }) => this.scenarios.stop(run, isShown),
            ),
        ]
    }
}
