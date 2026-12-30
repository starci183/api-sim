# api-sim

api-sim simulates the APIs, webhooks and screens of SePay, Meta (Facebook and Instagram), Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo, MISA AMIS, Dynamics 365, Booking.com, Agoda, Expedia, Trip.com and Traveloka. Use it to test an integration without real accounts.

## What you get

- Each vendor listens on its own port and keeps the vendor's own paths. Your app only changes the base URL.
- Test keys and tokens, generated for each installation.
- Webhooks sent to your app, signed the way each vendor signs.
- A [control API](./control-api.md) (needs an account) so that automated tests can create events, switch modes, move the clock and read the log.
- Web screens to try actions, change settings and read the log ([in the web app](#in-the-web-app)).

## In the web app

Sign in, then choose a made-up person to play (**Play** on the **Played people** page). The menu has:

- **Overview**: what needs a look, the steps to connect your app, each vendor's call address and webhook, the domain table.
- One page per vendor, with the **Call address** and two tabs, **Try it** and **Settings**.
- **Log** (`/logs`): filter by kind (**All kinds**, **API**, **Webhook**, **Control**), **Search by target**, **Vendor** and **Failures only**. Press a line for details; a webhook line has **Send again now**.
- **Connect AI** (`/connect`): **Create key** for an AI program ([MCP](./mcp.md)).

The **Try it** tab:

- Left: choose an action, fill in the form, press the button of the action. Where a person does it, press **Change** to play someone else. **Grant access** works only after your app has opened the vendor's sign-in page.
- While a vendor has no webhook address, the page asks for it on the spot (**Save the address**). Google has no such box.
- Right: choose how the vendor answers ([modes](./modes.md)): **Normal**, **Duplicate**, **10 s slow**, **Error 500**, **Token expired**.
- Below it, **What your app received**: the headers, the **Body**, the **App's answer** and the **Signed text, to compare with the app**. When your app answers wrongly, the page says why, when it retries, and offers **Send again now**.
- When an action sends no webhook, **Done, and no webhook was sent** appears under the button you pressed, with the reason, for example no webhook address yet or your app has not subscribed.
- **Simulated time and data**: **Retry speed**, **1 hour ahead**, **24 hours ahead**, **Back to real time** and the button that clears the data (for example **Clear SePay's data**). All vendors share the clock.

When your app opens a vendor's sign-in page, it gets a simulated permission page with **Allow** and **Deny**.

## What it does not do

- It is not a vendor service and never calls a vendor. No real payment, message or video exists.
- It does not replace a final check with real accounts. Some behaviour is a **guess**, because the vendor does not publish it. Each vendor page says so.
- It only serves the endpoints listed on each vendor page.
- Simulation data is not in a database. It lives in memory and in the `.sim/` folder. PostgreSQL only holds the accounts that sign in to api-sim itself. Redis holds the latest events of the [live stream](./control-api.md#live-stream) for a few minutes.

## All data is invented

Every name, phone number, email (`@example.test`), account number and transaction is invented. Never enter a real key or customer data here.

SePay, Meta, Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo, MISA AMIS, Dynamics 365, Booking.com, Agoda, Expedia, Trip.com, Traveloka, ezCloud and iPOS.vn are names of their owners. So are their logos, which are shown only so you can tell which vendor is simulated. This project is unofficial: api-sim is not affiliated with them.

Traveloka, Trip.com and their logos belong to their owners: each logo is the icon its owner publishes (`traveloka.com/favicon.ico`, `vn.trip.com/favicon64.png`), unchanged, shown only to tell which vendor is simulated.

## Licence

[MIT](https://github.com/starci183/api-sim/blob/main/LICENSE).

## Read next

1. [Run it locally](./start.md)
2. [Point your app at it](./connect.md)
3. [Webhooks](./webhooks.md) and [modes](./modes.md)
4. Vendor pages: [SePay](./vendors/sepay.md), [Meta](./vendors/facebook.md), [Google](./vendors/google.md), [TikTok](./vendors/tiktok.md), [Zalo](./vendors/zalo.md), [Agoda](./vendors/agoda.md), [Expedia](./vendors/expedia.md), [Booking.com](./vendors/booking.md), [Dynamics 365](./vendors/dynamics365.md)
5. [Plan](./plan.md)
