/** What an access key may do with each tool of the server. A tool that is not on this list does not compile. */

/**
 * - `shared`: tells of no shop.
 * - `own`: about one shop of the key's own; the first of them when none is named.
 * - `named`: about the shop it names, which must be the key's own.
 * - `keys`: the service answers or makes the key's own shops alone.
 * - `run`: about a story's run at one of the key's own shops.
 * - `delivery`: about a delivery of one of the key's own shops.
 * - `refused`: reads or changes what everybody shares.
 */
export type McpKeyRule = "shared" | "own" | "named" | "keys" | "run" | "delivery" | "refused"

/** The name of a tool of the server. */
export type McpToolName =
    | "list_vendors"
    | "get_vendor"
    | "get_origins"
    | "list_actions"
    | "read_log"
    | "read_clock"
    | "list_profiles"
    | "set_webhook"
    | "run_action"
    | "set_mode"
    | "set_retry_speed"
    | "replay_webhook"
    | "move_clock"
    | "create_profile"
    | "reset_data"
    | "list_shops"
    | "create_shop"
    | "update_shop"
    | "delete_shop"
    | "load_world"
    | "load_sample_world"
    | "list_scenarios"
    | "play_scenario"
    | "read_scenario_run"
    | "stop_scenario_run"

/** The rule of every tool; a name left out does not compile. */
export const MCP_KEY_RULES: Readonly<Record<McpToolName, McpKeyRule>> = {
    list_vendors: "own",
    get_vendor: "own",
    get_origins: "shared",
    list_actions: "shared",
    read_log: "own",
    read_clock: "refused",
    list_profiles: "refused",
    set_webhook: "own",
    run_action: "own",
    set_mode: "own",
    set_retry_speed: "own",
    replay_webhook: "delivery",
    move_clock: "refused",
    create_profile: "refused",
    reset_data: "refused",
    list_shops: "keys",
    create_shop: "keys",
    update_shop: "named",
    delete_shop: "named",
    load_world: "refused",
    load_sample_world: "refused",
    list_scenarios: "shared",
    play_scenario: "own",
    read_scenario_run: "run",
    stop_scenario_run: "run",
}
