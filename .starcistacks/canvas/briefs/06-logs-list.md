# Logs (gallery: logs/list, route /logs)

Signed-in developers can find a call or webhook and diagnose failures. Use GET /_sim/log and POST replay. Follow SimulationLogEntry and SimulationDelivery in be/src/modules/platform/simulation/simulation.contracts.ts.

Show eight entries from five vendors covering API, webhook and control events. Include a 500 response awaiting retry and a failed connection. Draw separate sections for logs/list, logs/list-detail, logs/list-empty, logs/list-no-match, logs/list-loading and logs/list-error.

Use the frame from brief 03. Replace the list with a table showing time, vendor, type, method and destination, response code or reason, and duration. Identify failures without relying on status codes. Search destinations, filter by vendor or type and add Errors only. Document client-side filtering in the note if GET /_sim/log lacks support.

Open details in a right drawer at 1440 and a separate screen at 390. Start with the outcome, for example a slow response with three retries left and the next attempt at 14:35. Offer Resend now for eligible entries, then collapsible request, signature and response sections. There is no page-wide primary action. Use Page, DataTable, Drawer, CodeBlock, Accordion, Chip and EmptyNotice. No conflicts.
