# Point your app at it

Your app calls a real address such as `https://graph.facebook.com`. Replace that origin with the simulator's address. Keep the rest of the path.

## Way 1: a base URL per vendor

Set the base URL in your own app's settings, one key per vendor. The key names are yours, for example:

```sh
META_API_BASE=http://127.0.0.1:4912
ZALO_API_BASE=http://127.0.0.1:4915
```

Some vendors use several host names. In the simulator all host names of one vendor share one port.

Official vendor libraries often hard-code the host. Configure the library's base URL if it allows that, or call HTTP directly.

## Way 2: the origin table

This call needs `$TOKEN`, see [sign in from a script](./control-api.md#sign-in-from-a-script).

The simulator serves a "real address to simulator address" table at `GET /_sim/origins`:

```sh
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/origins
```

The answer is an object: the keys are real addresses, the values are simulator addresses. A test setup can read it and rewrite addresses in your app's HTTP layer.

| Real address                                           | On your machine         | Public server                         |
| ------------------------------------------------------ | ----------------------- | ------------------------------------- |
| `https://my.sepay.vn`                                  | `http://127.0.0.1:4911` | `https://sepay.api-sim.starci.org`    |
| `https://userapi.sepay.vn`                             | `http://127.0.0.1:4911` | `https://sepay.api-sim.starci.org`    |
| `https://graph.facebook.com`                           | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://www.facebook.com`                             | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://facebook.com`                                 | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://graph.instagram.com`                          | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://accounts.google.com`                          | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://oauth2.googleapis.com`                        | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://openidconnect.googleapis.com`                 | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://www.googleapis.com`                           | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://sheets.googleapis.com`                        | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://mybusinessaccountmanagement.googleapis.com`   | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://mybusinessbusinessinformation.googleapis.com` | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://mybusiness.googleapis.com`                    | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://open.tiktokapis.com`                          | `http://127.0.0.1:4914` | `https://tiktok.api-sim.starci.org`   |
| `https://www.tiktok.com`                               | `http://127.0.0.1:4914` | `https://tiktok.api-sim.starci.org`   |
| `https://open-upload.tiktokapis.com`                   | `http://127.0.0.1:4914` | `https://tiktok.api-sim.starci.org`   |
| `https://openapi.zalo.me`                              | `http://127.0.0.1:4915` | `https://zalo.api-sim.starci.org`     |
| `https://oauth.zaloapp.com`                            | `http://127.0.0.1:4915` | `https://zalo.api-sim.starci.org`     |
| `https://business.openapi.zalo.me`                     | `http://127.0.0.1:4915` | `https://zalo.api-sim.starci.org`     |
| `https://api.connect.traveloka.com` | `http://127.0.0.1:4925` | `https://traveloka.api-sim.starci.org` |
| `https://receive-vendor-hotel.ctrip.com` | `http://127.0.0.1:4924` | `https://trip.api-sim.starci.org` |
| `https://gateway.fat.ctripqa.com` | `http://127.0.0.1:4924` | `https://trip.api-sim.starci.org` |
| `https://api.telegram.org`                             | `http://127.0.0.1:4916` | `https://telegram.api-sim.starci.org` |
| `https://supply.agoda.com`                             | `http://127.0.0.1:4923` | `https://agoda.api-sim.starci.org`    |
| `https://api.expediagroup.com`                         | `http://127.0.0.1:4926` | `https://expedia.api-sim.starci.org`  |
| `https://userapi.sepay.vn/v2`                          | `http://127.0.0.1:4911` | `https://sepay.api-sim.starci.org`    |
| `https://developer.misa.vn`                            | `http://127.0.0.1:4921` | `https://misa.api-sim.starci.org`     |
| `https://public.kiotapi.com` | `http://127.0.0.1:4917` | `https://kiotviet.api-sim.starci.org` |
| `https://id.kiotviet.vn` | `http://127.0.0.1:4917` | `https://kiotviet.api-sim.starci.org` |
| `https://apis.haravan.com` | `http://127.0.0.1:4918` | `https://haravan.api-sim.starci.org` |
| `https://accounts.haravan.com` | `http://127.0.0.1:4918` | `https://haravan.api-sim.starci.org` |
| `https://webhook.haravan.com` | `http://127.0.0.1:4918` | `https://haravan.api-sim.starci.org` |
| `https://<store>.mysapo.net` | `http://127.0.0.1:4919/<shop id>` | `https://sapo.api-sim.starci.org/<shop id>` |
| `https://login.microsoftonline.com`                    | `http://127.0.0.1:4920` | `https://dynamics365.api-sim.starci.org` |
| `https://<org>.crm.dynamics.com`                       | `http://127.0.0.1:4920` | `https://dynamics365.api-sim.starci.org` |

The last column is the [public server](./server.md).

## Keys and tokens

Never use real keys. Each vendor has its own test keys. Read them on the **Settings** tab of the vendor's page, or:

```sh
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/sepay
```

The keys are in `settings.values`. The vendor pages use this call.

## Host check

A vendor port only accepts a `Host` header of `127.0.0.1`, `localhost`, `[::1]`, `SIM_PUBLIC_HOST`, a real host of that vendor, or `<vendor>.<SIM_VENDOR_DOMAIN>`. Any other name gets `403 Forbidden: unknown Host`.
