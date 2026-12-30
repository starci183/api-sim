/** The name the MCP server takes in an AI program's settings. */
export const MCP_SERVER_NAME = "api-sim"

/** How many live keys an account may hold; the server refuses one more. */
export const MCP_KEY_LIMIT = 10

/** The longest name of a key the server accepts. */
export const MCP_KEY_NAME_MAX = 60

/** The tools of the MCP server, in the order of its contract (`be/contracts/api/api-sim@1.tools.json`). */
export const MCP_TOOL_NAMES = [
    "list_vendors",
    "get_vendor",
    "get_origins",
    "list_actions",
    "read_log",
    "read_clock",
    "list_profiles",
    "set_webhook",
    "run_action",
    "set_mode",
    "set_retry_speed",
    "replay_webhook",
    "move_clock",
    "create_profile",
    "reset_data",
    "list_shops",
    "create_shop",
    "update_shop",
    "delete_shop",
    "load_world",
    "load_sample_world",
    "list_scenarios",
    "play_scenario",
    "read_scenario_run",
    "stop_scenario_run",
] as const

/** One tool of the MCP server. */
export type McpToolName = (typeof MCP_TOOL_NAMES)[number]
