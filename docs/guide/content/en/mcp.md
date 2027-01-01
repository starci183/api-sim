# MCP for AI clients

api-sim has an MCP server, so an AI client (a coding assistant, for example) can use the simulator for you: set the webhook address, make a customer transfer money or write a message, and read the log. It does what the [control API](./control-api.md) does.

| Where       | MCP address                            |
| ----------- | -------------------------------------- |
| On your PC  | `http://127.0.0.1:4901/mcp`            |
| Public server | `https://api.api-sim.starci.org/mcp` |

It speaks streamable HTTP, keeps no session and answers JSON. Every call needs `Authorization: Bearer <your key>`.

All data is invented. An access key opens only the shops it made, so your AI client touches no other. Never enter a real API key, password or customer data, and tell your AI client the same.

## Make a key

Sign in to the web app, open **Connect AI** in the menu (`/connect`), type a name and create the key. Copy it right away: it starts with `apisim_` and is shown only once. You can have 10 live keys. Revoke a key on the same page; it stops working at once. A key also stops working when its account is disabled or deleted.

From a script, the same is `GET /mcp-keys`, `POST /mcp-keys` with `{"name": "..."}` and `DELETE /mcp-keys/<id>`, with your [access token](./control-api.md#sign-in-from-a-script).

Keep the key out of your repository. The Codex and Cursor examples below read it from an environment variable named `APISIM_KEY` (any name works).

## Claude Code

```sh
claude mcp add --scope user --transport http api-sim https://api.api-sim.starci.org/mcp --header "Authorization: Bearer apisim_…"
```

Replace `apisim_…` with your key. The command is one line, so it runs in PowerShell, cmd, bash and zsh. `--scope user` adds the server for all your projects. Claude Code saves the key in its own settings.

## Codex

In `~/.codex/config.toml`:

```toml
[mcp_servers.api-sim]
url = "https://api.api-sim.starci.org/mcp"
bearer_token_env_var = "APISIM_KEY"
```

## Cursor

In `~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (one project):

```json
{
  "mcpServers": {
    "api-sim": {
      "url": "https://api.api-sim.starci.org/mcp",
      "headers": { "Authorization": "Bearer ${env:APISIM_KEY}" }
    }
  }
}
```

Cursor puts the value of the environment variable where `${env:APISIM_KEY}` stands.

## Other clients

A client that connects to a remote MCP server over streamable HTTP and lets you set a header needs only:

- URL: `https://api.api-sim.starci.org/mcp` (or `http://127.0.0.1:4901/mcp`)
- Header: `Authorization: Bearer <your key>`

## Tools

The usual order is `list_vendors`, `set_webhook`, `run_action`, `read_log`.

| Tool              | Does                                                                        |
| ----------------- | --------------------------------------------------------------------------- |
| `list_vendors`    | Vendors with their address, mode, retry speed and webhook address            |
| `get_vendor`      | One vendor: settings and test keys, data, webhook deliveries                 |
| `get_origins`     | Which real host each simulator address stands in for                        |
| `set_webhook`     | Webhook address and setting values of one vendor                            |
| `list_actions`    | The actions, each with the JSON Schema of its input and an example          |
| `run_action`      | Do what a person does at a vendor                                           |
| `set_mode`        | Duplicate, slow, error or expired token; `normal` to return                  |
| `set_retry_speed` | Real retry schedule or a fast one                                           |
| `read_log`        | Log lines, by vendor, since a sequence, by text in the target (`q`) or only failures (`failed`)                                   |
| `list_scenarios` | The demo stories of each vendor, with their steps |
| `play_scenario` | Play a story, such as a customer who asks and orders on Zalo |
| `read_scenario_run` | How far a story is, and whether the app took and answered each event |
| `stop_scenario_run` | Stop a story that is playing |
| `replay_webhook`  | Send one delivery again                                                     |
| `read_clock`      | The simulated time                                                          |
| `move_clock`      | Move the clock forward, or back to the real time                            |
| `list_profiles`   | The invented people                                                         |
| `create_profile`  | Add an invented person                                                      |
| `list_shops`      | The invented [shops](./shops.md)                                            |
| `create_shop`, `update_shop` | Add a shop, change what it shows at a vendor or its bank accounts |
| `delete_shop`     | Delete a shop with its keys and data                                        |
| `load_world`      | Load a [world file](./shops.md#the-world-file), or only check it            |
| `load_sample_world` | Return to the built-in sample                                             |
| `reset_data`      | Throw data away and go back to the loaded world or the samples, for one vendor, one shop or everything. It affects everybody who shares the installation |

### What a key may do

An access key is held to the shops it made itself, here as at the [control API](./control-api.md):

- `create_shop` makes a shop of the key, at most 3 at once. `list_shops` lists those alone, and `update_shop` and `delete_shop` work on those alone.
- The tools about a shop, `read_log`, `replay_webhook` and the stories work on the key's own shops; a call that names no shop means the first of them, not the first of the installation.
- Any other shop, its deliveries and its story runs are "not found".
- What everybody shares is refused to a key: `read_clock`, `move_clock`, `list_profiles`, `create_profile`, `reset_data`, `load_world`, `load_sample_world`.

Every call over MCP carries a key, so make a shop before anything else.

A tool that is about a vendor takes `shop`, and at SePay `account`; without them it means the first shop. Saving a world file is done with `GET /_sim/world`, since answers here are cut.

## Limits

- Long texts in an answer (log bodies, file contents) are cut at 2000 characters and marked.
- `read_log` answers 20 lines unless you ask for more, at most 100.
- One request body is at most 1.5 MB.
- At most 600 requests a minute from one address, one call in each: an array of calls answers 400.
- Only `POST` works; `GET` and `DELETE` answer 405. A browser page of another site is refused.
