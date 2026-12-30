# Vendor preview (gallery: vendor/preview, route /<vendor>/preview)

Developers act as customers in a familiar vendor interface and inspect what their app receives and sends. This covers /zalo/preview, /meta/preview, /sepay/preview, /google/preview, /tiktok/preview and /telegram/preview. The two top tabs are Preview, initially selected in place of Try it, and Settings.

## Shared frame

The left column holds identities and quick replies. The center holds the customer phone on white. The right shows app activity, scenarios, vendor response mode, clock and reset. Vendors supply their phone, quick replies, call names and optional screen selector for Facebook Page, Messenger or Instagram. Other actions opens the existing form in a drawer over the phone.

Use three columns when space allows. From 768 wide, place the phone on the left and remaining sections in one right column, using the 960 threshold with a collapsed sidebar. Below that, including 390, show only the phone with two header buttons for the other panels. At 1366 × 650, scale down the entire phone to fit, scroll side columns independently and keep the page fixed. Meta and SePay put their screen selector above the identity column to save phone height and avoid duplicate titles.

Lay out the screen once at 390 × 780 (9:18) and scale it as a unit. The CSS device frame measures 426 × 810 with a dark metallic edge, side buttons, a black status-bar island and a bottom indicator. Omit manufacturer branding. Hide the frame at 390.

Expand and Restore sit beside the phone. Expanded mode fills the window height, even beyond native scale. Keep scenarios on the left, phone centered and activity on the right. Below 1280, stack scenarios above activity on the right. At 390 the phone fills the width with square corners. Preserve conversation and focus. Animate for about 250 ms or switch immediately with reduced motion. Escape or another press restores the previous view.

## Zalo

For vendor/preview-zalo-kinds, use dimensions from screen recordings normalized to 390. OA images occupy almost the full width with captions beneath in the same block and no adjacent avatar. Customer portrait images are 189 wide. Stickers are 94 wide with no background. File cards are 280 wide with icon, bold name and type. Location cards are 246 wide with the customer avatar above an illustrated map and a location label below. Wide template cards start with the account image and use 13-point text. Place time in a separate small pill beneath each card.

For vendor/preview-zalo-asks, uppercase button strips span the bubble under the text, each 28 high with a gap of 4. Query buttons send their text. oa.query.show appears in chat and oa.query.hide stays hidden. Website buttons open a new tab. Call and SMS buttons are inactive.

An information request has an image, title, sentence and Share information button. Collect full name, phone, address, ward and province. Birth date and gender are optional. After submission the card confirms sharing and the app receives user_submit_info. Both layouts are estimates without screenshots.

Send user_seen_message once per OA message visible in the current identity's phone in the active tab. Reloading must not repeat delivery. Other actions includes a default-on read receipts switch so developers can simulate unread messages.

Customers can send text, a local JPEG or PNG up to 1 MB, one of three server stickers, a sample location or a sample file. Put the last two under More. Recording, calling, info, catalog and heart controls remain inactive because the API carries no such events. Omit customer typing and read indicators.

## Facebook Page owner

For vendor/preview-page-owner, list the Page first as Page owner only on the Page screen. Offer Reply and Hide or Unhide for each customer comment. Dim hidden comments and mark them hidden. Until the owner chooses a reply target, show guidance in the composer. App and owner replies use the Page identity with an Author label. The owner cannot like posts or send messages.

## Server capabilities

The GET /_sim/actions snapshot from 2026-12-30 distinguishes existing support from small api-sim additions and work requiring new vendor operations.

- Zalo supports messages (text, image, sticker, file and location), read without reply, press, share-info, follow and template-delivered. Apps can send button messages and request_user_info. Custom files and coordinates need a small addition.
- Messenger and Instagram support messages (text, local image and quickReply), read and block. Apps can send private replies, quick replies, typing and read signals. The current view needs no additions.
- Facebook Page supports comments including replies, comments-edit, comments-delete, owner comments-reply and comments-hide, likes, posts and leads. Identifying app posts needs a small addition.
- SePay transfers include amount, memo, account and direction. Exact payments, short payments and incorrect memos all use transfers. Recording the sender needs a small addition.
- Google supports reviews, reviews-delete, events, events-delete, cells, files and files-delete. Reviews need no additions.
- TikTok supports publish-finish including failure reasons and revoke. No additions are needed.
- See the separate Telegram drawing and branch for that vendor.
- All vendors support response mode via PUT /_sim/mode, the clock, webhook replay and reset.

Each store has separate accounts per vendor through /_sim/shops and ?shop=. Switch stores in the header. POST /_sim/world imports a file, GET /_sim/world exports it and GET /_sim/world/sample supplies the sample file. Reset restores the imported file.

Images fetched for the phone preview neither create app activity nor consume a configured failure. App-initiated downloads still appear in the log.

## Public preview and live activity

The public /preview shows independent sample stories for Zalo, Messenger, Instagram and Facebook Page. Each phone links to vendor Preview and Settings. Add SePay, Google, TikTok and Telegram when their samples exist.

For sim-live SSE, animate each new bubble or row once for 150 to 250 ms. Suppress replay on reload, tab change and reconnection. Replace Sending with the result in place. Place sim-scenarios stories above the vendor response controls and omit the section when empty.

## States and implementation

Draw vendor/preview, vendor/preview-zoom, vendor/preview-zalo-kinds, vendor/preview-zalo-asks, vendor/preview-page-owner, vendor/preview-no-webhook and vendor/preview-fault separately. Follow existing vendor loading and unavailable states.

Use GET /_sim/state/:vendor, GET /_sim/log, GET /_sim/profiles, GET /_sim/clock, POST /_sim/:vendor/:action, PUT /_sim/mode/:vendor and POST /_sim/deliveries/:id/replay. Use the sample store until the sim-shops contract is available. Signed-in users need a selected identity. The current frame directs everyone else to identity selection.

Keep the api-sim brand in the header and omit simulation text beside the phone. Call the clock section Time and data. Draw only interactions supported by the vendor's public API and webhook events.

Use Page chrome="panes" with header tabs, PaneGrid, Pane collapse="drawer", PaneSection, ListBox, Section kind="list", Select, Alert, Button, Drawer and DescriptionList. The phone lives in Fragment. The primary action sends a message or sets the webhook when absent. No conflicts.
