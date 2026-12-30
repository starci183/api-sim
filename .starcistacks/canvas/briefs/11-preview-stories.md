# Scenarios (gallery: vendor/preview-stories, route /<vendor>/preview and gallery: preview/stories, route /preview)

Signed-in users can run a vendor workflow in one click and watch the phone and webhook activity step by step. Examples include placing a Zalo order, receiving a SePay payment and posting a Google review. Hide this area for guests on /preview.

## Operations and states

GET /_sim/scenarios lists scenarios. POST /_sim/scenarios/:id/runs returns a run ID immediately. GET /_sim/scenarios/runs?shop= reads the store run. DELETE /_sim/scenarios/runs/:run stops it. A scenario frame on GET /_sim/stream triggers a refresh. The server supplies names and steps for 23 scenarios in vi and en.

A run can be active, complete, stopped or interrupted by vendor rejection. Steps can be upcoming, current, complete, unhandled by the app or disconnected. Draw the list, normal and expanded runs, completion with a disconnected app or app error, cross-vendor payment and completion, all scenarios and all scenarios during a run. Reuse neighboring loading and server failure states. Stopping changes only the heading.

## Interaction

Use Section kind="list" with a Run IconButton per row, Tabs appearance="primary" for speed, a dense vertical Stepper and Button. Run changes to Stop during playback. Each scenario supplies its customer and selects that identity on the phone. A vendor page lists only relevant scenarios. The unfiltered /preview groups all scenarios by vendor.

Place the list above vendor response controls. Move the active run above app activity so steps stay visible as webhooks arrive. Mark simulated app replies as sample replies. In expanded mode at 1200 and above, place steps left, phone center and activity right. Below that, place steps above activity. This later direction supersedes brief 09 for expanded scenarios.

Each step names a vendor and screen. Switch the phone in place from Zalo to the banking app, back to Zalo and then to Google. Keep the vendor page stable. Stay on the final phone until Back to list restores the original.

At 1x show the banking home, transfer form, confirmation and completion with balance notification for about one second each. Use the amount and order ID supplied by the app and the selected bank, defaulting to Vietcombank. The server transfers once and the phone controls wait during playback.

During a cross-vendor run include every participating vendor in app activity with a logo per row. Otherwise omit logos in the single-vendor list. On /preview show steps, phone and activity side by side above the list and stack them on narrow screens. Remove the former link to a separate vendor phone.
