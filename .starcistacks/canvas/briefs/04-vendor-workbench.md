# Vendor workbench (gallery: vendor/workbench, route /sepay, shared by /meta, /google, /tiktok and /zalo)

Signed-in developers act as customers or vendors and see what their app receives and returns.

## Operations and data

The action catalog under development in a separate branch uses GET /_sim/actions for vendor actions, names, summaries, JSON Schema and examples. Existing operations include POST /_sim/:vendor/:action, GET /_sim/:vendor, PUT /_sim/app/:vendor, PUT mode, PUT retry-speed, POST clock, POST reset, GET /_sim/log and POST replay.

Use the policies in be/src/modules/domain/<vendor>/*action*.policy.ts. The SePay example sends VND 250,000 with memo DH1042 to the first account. The app returns 200 after 17 ms. The Zalo customer asks “Shop còn áo size M không?”.

## States

Draw a separate section for each state under vendor/. Use workbench for a successful SePay transfer, workbench-zalo for more actions, workbench-no-webhook for inline address entry, workbench-failed for a 500 response with retry schedule and Resend now, workbench-editing for one invalid field, workbench-settings for Settings, workbench-loading and workbench-error.

## Layout

Use the frame from brief 03. Start with the vendor name, copyable API address and Try it and Settings tabs. At 1440, the left column of Try it has an inline identity switch, action selector and a short generated form with sample values. The selected action names the single primary button, such as Transfer.

The right column shows what the app received. Expand the newest entry with response code, elapsed time, body and signature above earlier entries. Place a compact scenario selector above it for duplicate, delayed, 500 and expired-token cases. Default to Normal. Highlight exceptions and offer a return to Normal. Collapse the clock, retry speed and reset controls. At 390, show the action first and results immediately below the button.

Use Page tabs, Form, Select, Input, SegmentedControl, CodeBlock, Accordion, Alert, Chip, CopyField, EmptyNotice and Skeleton. Link to /logs prefiltered by vendor. This shared layout replaces empty tabs for all five vendors. Explain in the notes that the vendor-specific windows in plan.md will follow as a separate tab.
