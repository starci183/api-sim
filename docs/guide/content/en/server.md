# Public server

A public installation anybody may sign up to. It runs on Docker Swarm and is the only deployed environment; development runs on your own machine ([start](./start.md)).

| What               | Address                               |
| ------------------ | ------------------------------------- |
| Screens            | `https://api-sim.starci.org`          |
| Sign-in API        | `https://api.api-sim.starci.org`      |
| This documentation | `https://doc.api-sim.starci.org`      |
| SePay | `https://sepay.api-sim.starci.org` |
| Meta | `https://meta.api-sim.starci.org` |
| Google | `https://google.api-sim.starci.org` |
| TikTok | `https://tiktok.api-sim.starci.org` |
| Zalo | `https://zalo.api-sim.starci.org` |
| Telegram | `https://telegram.api-sim.starci.org` |
| KiotViet | `https://kiotviet.api-sim.starci.org` |
| Haravan | `https://haravan.api-sim.starci.org` |
| Sapo | `https://sapo.api-sim.starci.org` |
| Dynamics 365 | `https://dynamics365.api-sim.starci.org` |
| MISA AMIS | `https://misa.api-sim.starci.org` |
| Booking.com | `https://booking.api-sim.starci.org` |
| Agoda | `https://agoda.api-sim.starci.org` |
| Expedia | `https://expedia.api-sim.starci.org` |
| Trip.com | `https://trip.api-sim.starci.org` |
| Traveloka | `https://traveloka.api-sim.starci.org` |

The vendor addresses come from `SIM_VENDOR_DOMAIN=api-sim.starci.org`.

## Read before using it

- **Each person has shops of their own.** You see and change only yours; to anybody else they do not exist. See [who sees what](#who-sees-what).
- **Never enter a real key or customer data.**
- A new account works right after sign-up.
- A script signs in at `https://api.api-sim.starci.org/auth/login` with `Origin: https://api-sim.starci.org`, then calls `https://api-sim.starci.org/_sim/...` with the token ([how](./control-api.md#sign-in-from-a-script)).
- Only `AUTH_SIGNUP_ALLOWED` decides who may sign up. The operator sets it.
- Vendor endpoints only check the vendor's simulated token; they need no api-sim account.
- Webhooks only reach hosts the operator lists. See [webhooks](./webhooks.md#which-hosts-may-receive).

## Who sees what

At your first sign-in you have one shop, "Tiệm Mẫu", with sample data. One person may have up to 6 shops, those made by their [access keys](./mcp.md#make-a-key) among them.

| What | Who sees it | Who changes it |
| --- | --- | --- |
| A shop with its keys, webhooks, log and stories | Its owner, and the access key that made it | The same |
| The built-in played people | Everybody | An operator |
| The played people you create | You alone | You alone, up to 20 people |
| The simulated clock | Everybody | An operator |
| Loading and saving a world file; a reset that names no shop | An operator | An operator |

An operator can open any shop whose id they know. Loading a file, returning to the sample and resetting everything change only the operators' own shops: those of persons stay as they are.

The server holds 200 shops. When it is full, the oldest first shop at which nothing was ever done is closed to make room; its owner gets a new one at the next visit.

`SIM_OPERATORS` says who is one: a list of account ids, which `GET /_sim/me` answers. Unset, nobody is.

A vendor call whose credentials belong to no shop is in nobody's log but an operator's. If a call of your app is missing, check its credentials.

An installation on your own machine sets `SIM_OPERATORS=everyone`: all accounts share one set of shops and every one is an operator.

## Set up your own domain

1. Set `SIM_VENDOR_DOMAIN=<your-domain>`. Each vendor is then at `https://<vendor>.<your-domain>`.
2. Point DNS for `sepay`, `meta`, `google`, `tiktok`, `zalo`, `telegram`, `kiotviet`, `haravan`, `sapo`, `dynamics365`, `misa`, `booking`, `agoda`, `expedia`, `trip`, `traveloka` and for the web app at your server.
3. Put an HTTPS proxy in front of ports 4911 to 4926 that keeps the `Host` header.
4. Set `SIM_PUBLIC_HOST` to the host name of the web app, `SIM_UI_ORIGIN` to its address, and `SIM_LISTEN=0.0.0.0` inside a container.
5. List the hosts that may receive webhooks in `SIM_WEBHOOK_HOSTS`.
6. Limit sign-up with `AUTH_SIGNUP_ALLOWED`: a comma-separated list of emails, or `none` to close it. Empty means anyone may sign up.
7. Say how the data is split with `SIM_OPERATORS`: unset, each person has shops of their own; `everyone`, the whole team shares them. Do not set `everyone` where anyone may sign up.

A list does not prove who somebody is: api-sim sends no mail, so whoever knows a listed email that has no account can sign up with it. The owner of the email takes the account back with Google or GitHub, which stay open to the listed emails.

Note: `/_sim` asks for an account's token. With `SIM_OPERATORS=everyone`, whoever may sign up controls the whole simulator.

A Docker Swarm example is in `.starcistacks/prod/app/infra/swarm/stack.yaml`. See [environment keys](./env.md).
