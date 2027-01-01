# Shops

One api-sim can hold up to 10 invented shops side by side. It starts with one, `tiem-mau` ("Tiệm Mẫu"); if you never add another, nothing changes for you. That is an installation all its accounts share, as the one on your machine. On the [public server](./server.md#who-sees-what) each person has up to 6 shops that nobody else sees.

## Each shop is a customer of its own

At every vendor a shop has its own app, keys, webhook address, [mode](./modes.md), retry speed and data. At SePay every bank account has its own token, address and key, unless the [world file](#the-world-file) lets several share one.

- **The credentials in a call decide the shop**: the token, app id, client key or code your app sends. The shop chosen on the screen never matters to a vendor's API.
- The token of one shop never opens the data of another. The answer is the vendor's own answer for something unknown.
- A vendor's permission page shows the shop the app id belongs to.
- A webhook goes to the address of the shop where the event happened, signed with that shop's secret. Retries and replays keep that address.
- The clock and the played people are one for all shops.

| Vendor   | A shop is                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------ |
| SePay    | Its bank accounts                                                                                                  |
| Facebook | An app with one Page and its Instagram account                                                                     |
| Zalo     | An app with one Official Account                                                                                   |
| TikTok   | An app, and the shop's TikTok account. At `tiem-mau` that is the account of `p-an`, elsewhere `shop:<shop id>`     |
| Google   | An OAuth client with one business location. At `tiem-mau` it belongs to `p-an`, elsewhere to whoever signs in |
| Telegram | One bot                                                                                                            |

## Set up a shop

Every vendor is set up by itself: changing the name at Zalo changes no other vendor. These calls need `$TOKEN`, see [sign in from a script](./control-api.md#sign-in-from-a-script).

```sh
# a second shop; its name stands at every vendor until you change it there
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/shops \
  -H 'content-type: application/json' -d '{"name":"Tiệm Mây Trắng"}'
# what it shows at Zalo; the answer above gave the id
curl -H "Authorization: Bearer $TOKEN" -X PATCH http://127.0.0.1:4901/_sim/shops/<id> \
  -H 'content-type: application/json' -d '{"places":{"zalo":{"description":"Bánh nướng mỗi sáng.","verified":true}}}'
# its keys and its webhook address
curl -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/state/zalo?shop=<id>"
curl -H "Authorization: Bearer $TOKEN" -X PUT "http://127.0.0.1:4901/_sim/app/zalo?shop=<id>" \
  -H 'content-type: application/json' -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/zalo-2"}'
```

A control call without `shop` means the first shop of `GET /_sim/shops`. At SePay `&account=<bank account id>` names a bank account. All calls are in the [control API](./control-api.md#shops).

A shop keeps its account at a vendor under `places.<vendor id>`: a name, what that vendor shows of a shop, and in `fields` what it calls the account, such as a name in links, a property id or a shop domain. The Facebook Page and its Instagram account are `meta`. `accountForm` in `GET /_sim/vendors` says which of these a vendor has; it is `null` for a vendor without one. The first values are made from the shop's id, a reset keeps what you set, and the world file has the same `places` in each shop. A key a vendor does not have is refused.

| Vendor     | What it shows                                                                                                  | In `fields` |
| ---------- | -------------------------------------------------------------------------------------------------------------- | ----------- |
| `meta`     | `name`, `logo`, `cover`, `kind`, `description`, `greeting`, `phone`, `address`, `followers`, `verified`        | `handle`, `pageId` (digits) |
| `zalo`     | `name`, `logo`, `cover`, `kind`, `description`, `greeting`, `followers`, `verified`                            |             |
| `tiktok`   | `name`, `logo`, `description`, `followers`, `verified`                                                         | `handle`    |
| `google`   | `name`, `logo`, `cover`, `kind`, `description`, `phone`, `address`                                             |             |
| `telegram` | `name`, `logo`, `description`, `greeting`                                                                      | `handle`    |

Some of these fields are secrets (`isSecret` in `accountForm`), such as the API key secret of a booking system. You set one like any other field and an empty text takes it away, but nothing shows it again: the shop only says under `secrets` whether it is set, and neither the log nor a saved file holds it. It stands unencrypted in api-sim's data folder, as every key here does, so prefer a test key to a real one.

A picture is a `data:` URL of a PNG, JPEG or WebP: at most 1 MB, 16 to 4096 pixels a side. api-sim looks at the content, not at the name. SVG and picture addresses are refused.

## The world file

One JSON file describes a whole world: shops, people, old posts, comments, conversations, Google reviews and transfers. Good for a demonstration, or for starting every test from the same place.

```json
{
  "apiSimWorld": 1,
  "people": [
    { "id": "ha", "name": "Lê Ngọc Hà", "color": "violet" },
    { "id": "nam", "name": "Trần Hoài Nam", "phone": "0900000012" }
  ],
  "shops": [
    {
      "id": "tiem-mau",
      "name": "Tiệm Mẫu",
      "kind": "Đồ thủ công",
      "followers": 1280,
      "places": {
        "meta": { "greeting": "Tiệm Mẫu chào bạn, bạn cần gì ạ?", "fields": { "handle": "tiem.mau" } }
      },
      "bankAccounts": [{ "bank": "Vietcombank", "number": "0000111122", "balance": 5000000 }],
      "posts": [
        {
          "on": "facebook",
          "text": "Giỏ mây mới về, nhắn tiệm giữ giúp nhé.",
          "likes": 24,
          "at": "-2d",
          "comments": [
            {
              "from": "ha",
              "text": "Còn cỡ nhỏ không tiệm?",
              "at": "-1d20h",
              "replies": [{ "from": "shop", "text": "Dạ còn ạ.", "at": "-1d19h" }]
            }
          ]
        }
      ],
      "transactions": [{ "amount": 350000, "content": "DH1001 thanh toan", "at": "-1d" }]
    },
    {
      "id": "tiem-may",
      "name": "Tiệm Mây Trắng",
      "kind": "Tiệm bánh",
      "phone": "0900000099",
      "bankAccounts": [
        { "bank": "MBBank", "number": "0000555566" },
        { "bank": "ACB", "number": "0000777788" }
      ],
      "conversations": [
        {
          "on": "zalo",
          "person": "nam",
          "messages": [
            { "from": "customer", "text": "Tiệm nhận đặt bánh sinh nhật không?", "at": "-5h" },
            { "from": "shop", "text": "Dạ có ạ.", "at": "-4h50m" }
          ]
        }
      ],
      "reviews": [
        {
          "person": "nam",
          "stars": 5,
          "text": "Bánh thơm, giao đúng giờ.",
          "at": "-3d",
          "reply": { "text": "Tiệm cảm ơn bạn ạ.", "at": "-2d" }
        }
      ]
    }
  ]
}
```

```sh
# only read it: lists every mistake and changes nothing
curl -H "Authorization: Bearer $TOKEN" -X POST "http://127.0.0.1:4901/_sim/world?check=true" \
  -H 'content-type: application/json' -d @world.json
# load it
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/world \
  -H 'content-type: application/json' -d @world.json
# save the present state in the same form
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/world > world.json
```

- Loading **replaces** the shops, the people and their data. A file with a mistake is refused whole and changes nothing; the answer names the place of each mistake, such as `shops[1].posts[0].on`.
- A shop with the same `id` keeps its keys, tokens and webhook addresses, so a connected app stays connected. A new `id` gets new keys. The ids at the vendors (Page id, OA id) are made from it.
- `at` is a moment (`2026-01-15T09:30:00+07:00`) or a time before the load (`-3d2h15m`). It may not lie in the future.
- `kind`, `description`, `logo` and the like, written on the shop itself, are copied to every vendor that says nothing of its own.
- Pictures lie in `pictures`: a name of your own to a `data:` URL. `logo`, `cover` and `picture` use that name.
- Bank accounts with the same word in `connection` share one token, webhook address and key.
- A review of a `person` carries their name, at most one for each person and shop. With `name` instead it is from a customer nobody can play; with neither the customer hides who they are.
- Loading sends no webhook: everything in the file is the past.
- `apiSimWorld` is the version of the form, now `1`. The file may be up to 8 MB.
- A Telegram conversation holds text and pictures only: no groups, buttons or files.
- Not in the file: Zalo message templates, lead forms, Google calendars and files, TikTok videos, deliveries and the log.

**Keys**: a saved file holds none. With `?keys=true` it holds the test keys and webhook addresses of every shop; keep such a file to yourself.

## Reset

- `POST /_sim/reset` returns to the loaded world, or to the built-in sample if none was loaded. Keys and tokens stay.
- `{"shop": "<id>"}` resets that shop only, `{"vendor": "zalo"}` the first shop at Zalo, both together that shop at that vendor.
- `POST /_sim/world/sample` forgets the loaded world and every shop but `tiem-mau`.

## Show one shop only

For a demonstration to somebody who should not see the other shops, open the web app with `?only=<shop id>`, for example `http://127.0.0.1:4900/zalo?only=tiem-may`. That browser tab then shows this shop alone, and a reset there resets this shop alone. `?only=` with nothing after it leaves this mode.

**It hides, it does not protect.** Whoever has an account can still ask the control API for every shop.
