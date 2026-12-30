# api-sim plan

Updated 30/12/2026. A shorter English version of the [Vietnamese plan](https://github.com/starci183/api-sim/blob/main/docs/guide/content/vi/plan.md), which is the full one. Back to the [overview](./index.md).

## Scope

The simulator serves the APIs, webhooks, OAuth sign-in and screens of SePay, Meta (Facebook and Instagram), Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo, MISA AMIS, Dynamics 365, Booking.com, Agoda, Trip.com and Traveloka. It also reproduces situations that are hard to get from a real vendor: duplicates, delays, server errors and expired tokens. An app in any language can use it, because it only speaks HTTP.

It does not replace a final test with the real vendor, never forwards a request to a vendor, does not simulate app review, advertising or ranking, and is not a load testing tool.

Nothing in this plan has been checked against a real vendor. Where vendor documents are silent or contradict each other, the code picks one behaviour; each [vendor page](./vendors/sepay.md) says which ones are guesses.

## What exists

- APIs, webhooks and retries for every vendor, and vendor sign-in where the vendor has one.
- Five modes, a clock that can be moved, a log, delivery replay and reset.
- The [control API](./control-api.md) under `/_sim`. Every call except `health` needs an account.
- Sign-up and sign-in with email and password. Sign-up signs you in at once.
- Real pictures (JPEG or PNG, up to 1 MB) for Meta, Zalo and Telegram customer messages.
- Up to ten [shops](./shops.md) side by side, each with its own keys, webhook address and data at every vendor, and a world file to load and save.
- A webhook allow list, and a [public mode](./server.md) with one host name per vendor.
- Web screens: landing page, account pages, overview, profiles, log, access keys for AI clients, and for each vendor a page to try its actions and a settings tab. The vendor consent pages have allow and deny buttons.
- This documentation site, in Vietnamese and English.

## What is not done

- Windows that look like the vendor's own: transactions, chats, pages, calendar, videos and template messages. The forms on the vendor page do these actions meanwhile.
- Ending a Messenger subscription after an hour of failures, and a Zalo one when delivery keeps failing.
- A log warning when a Google watch address uses plain HTTP.
- Checking Zalo template messages against the newer ZBS Template Message documents.
- SePay OAuth 2.0 webhook authentication.
- Screenshots in the README and a small example app that receives webhooks.
- A guide for contributors and for adding a vendor.

## Safety rules

These are required for every change.

1. The words "SIMULATION: not the vendor's real page" show on every screen except the preview pages (`/preview` and `/<vendor>/preview`). No setting turns them off and no button closes them. Inside the app they stand in the top bar, on a phone as the line under the page name. The landing page, the sign-in pages and the permission pages carry them as a banner across the top. A preview page does not have them; it stands inside the api-sim bar, with the logo and the name, and has no field for a password, a one-time code or a card. The setup pages of the vendors and the permission pages always have them.
2. No password, OTP or card field on a vendor screen. Signing in there means choosing a profile. A password field exists only on the simulator's own account pages.
3. A vendor's logo only tells which vendor is meant. It stands beside the vendor's name, in its owner's shape and colours, and never in place of the api-sim logo. Fonts and pictures of a vendor are not copied. The phones of the preview pages follow the measures of the vendor's own screen, drawn by hand with invented content; no other page copies a vendor's page. A permission screen with a vendor logo still carries the simulation banner and the line "Simulated permission request", and has no field for a password, OTP or card.
4. It listens on `127.0.0.1` only, unless the operator turns on public mode. Unknown `Host` headers are refused.
5. The control API needs an account token and refuses browser calls from other sites.
6. Webhooks are never sent to a vendor's real domain.
7. All sample data is invented; email addresses use `example.test`.
8. Before each push, files and git history are scanned for keys, tokens and real people's data.

## Order of work

| Stage                            | Done                                                                           | Not done                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| 0. Common frame                  | Vendor ports, data store, log, clock, webhooks and retries, modes, control API | Rechecking the simulation words and layout criteria on a live run                              |
| 1. SePay, Facebook and Instagram | API, webhooks, sign-in, action forms, consent pages                            | Vendor windows, screenshots, example app                                                       |
| 2. Google                        | API, webhooks, sign-in, action forms, consent page                             | Calendar, Sheets and Drive windows                                                             |
| 3. TikTok                        | API, webhooks, sign-in, action forms, consent page                             | Vendor windows                                                                                 |
| 4. Zalo                          | API, webhooks, permission, template messages, action forms, consent page       | Vendor windows, ZBS documents                                                                  |
| 5. Telegram                      | Bot API, long polling, webhooks, groups with privacy mode, action forms        | Chat screen, other methods, several bots                                                       |
| 6. Next vendors                  |                                                                                | Not chosen. Candidates: payOS, VNPay, MoMo, GHN, GHTK, email, KiotViet, Haravan, Sapo, YouTube |

Publishing to npm is not planned for now.
