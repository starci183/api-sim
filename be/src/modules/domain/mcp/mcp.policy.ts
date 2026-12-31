/** Who the MCP server is and what it tells every client. */

/** The server name, and the name of its contract file. */
export const MCP_SERVER_NAME = "api-sim"

/** The version of the tool catalog; its major is that of the committed contract. */
export const MCP_SERVER_VERSION = "1.0.0"

/** What the model is told about the whole server. */
export const MCP_INSTRUCTIONS: string = [
    "api-sim is a simulator of the SePay, Meta, Google, TikTok, Zalo, Telegram, Agoda, Expedia, MISA AMIS, KiotViet, Haravan, Sapo and Dynamics 365 APIs, with their webhooks.",
    "All data is invented and shared by everybody who uses this installation.",
    "Never enter a real API key, password or customer data.",
    "Several invented shops may stand side by side, each with its own keys and webhook addresses: see list_shops; a call that names no shop means the first.",
    "An access key sees and changes only the shops it made, at most 3 at once: make one with create_shop before anything else.",
    "The usual order: list_vendors, set_webhook, run_action, read_log. Read list_actions before the first run_action.",
].join(" ")
