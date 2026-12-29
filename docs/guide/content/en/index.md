# api-sim

api-sim simulates the APIs, webhooks and screens of five vendors: SePay, Meta (Facebook and Instagram), Google, TikTok and Zalo. Use it to test an integration without real accounts.

## What you get

- Each vendor listens on its own port and keeps the vendor's own paths. Your app only changes the base URL.
- Test keys and tokens, generated for each installation.
- Webhooks sent to your app, signed the way each vendor signs.
- A [control API](./control-api.md) (needs an account) so that automated tests can create events, switch modes, move the clock and read the log.
- Web screens to change settings and read the log.

## What it does not do

- It is not a vendor service and never calls a vendor. No real payment, message or video exists.
- It does not replace a final check with real accounts. Some behaviour is a **guess**, because the vendor does not publish it. Each vendor page says so.
- It only serves the endpoints listed on each vendor page.
- The vendor screens are not finished. At the time of writing, only the settings tab has content. Do the rest through the [control API](./control-api.md).
- Simulation data is not in a database. It lives in memory and in the `.sim/` folder. PostgreSQL only holds the accounts that sign in to api-sim itself.

## All data is invented

Every name, phone number, email (`@example.test`), account number and transaction is invented. Never enter a real key or customer data here.

SePay, Meta, Google, TikTok and Zalo are names of their owners. So are their logos, which are shown only so you can tell which vendor is simulated. This project is unofficial: api-sim is not affiliated with them.

## Licence

[MIT](https://github.com/starci183/api-sim/blob/main/LICENSE).

## Read next

1. [Run it locally](./start.md)
2. [Point your app at it](./connect.md)
3. [Webhooks](./webhooks.md) and [modes](./modes.md)
4. Vendor pages: [SePay](./vendors/sepay.md), [Meta](./vendors/facebook.md), [Google](./vendors/google.md), [TikTok](./vendors/tiktok.md), [Zalo](./vendors/zalo.md)
5. [Plan](./plan.md)
