# Connect AI (gallery: connect/ai, route /connect)

The owner requested an MCP endpoint for users. Aim for a one-minute setup in Claude Code, Cursor or Codex so the client can run tests.

## Operations and data

The parallel API work covers GET /mcp-keys, POST /mcp-keys returning the full key once, and DELETE /mcp-keys/:id. The API server receives POST /mcp at https://api.api-sim.starci.org/mcp.

Keys have a name, creation date, last use and optional expiration. Allow up to 10 active keys. Sample keys include “Claude Code at home”, created 29 December 2026 and used five minutes ago, and “Office Cursor”, created 28 December 2026 and unused. Draw only apisim_… as the key placeholder. Users see only their keys. Explain beside Create key that AI can affect shared test data.

## States and layout

Draw each state under connect/ separately. Use ai with two keys, ai-empty with three setup steps, ai-editing with a name error, ai-created with the one-time key embedded in copyable configuration, ai-revoke confirming which client loses access, ai-limit at ten keys, ai-loading and ai-error.

Use the frame from brief 03. Start with one line on AI capabilities and the primary Create key button. Offer copyable setup tabs for Claude Code, Cursor, Codex and other clients. Pending syntax confirmation, show the endpoint and Authorization header with a Bearer placeholder.

List names, creation times, last use and revoke actions without filters. Offer three copyable prompts matching the landing page. A collapsed capabilities row shows the tool count and expands to names and descriptions. This new page uses Page, Section, Tabs, CodeBlock, CopyField, DataTable, Dialog, AlertDialog, Accordion and EmptyNotice. No conflicts.
