# Use it in an end-to-end test

A test of your app can use api-sim as the outside world: a shop of its own, a customer it plays, a reading of what your app changed at the vendor, a wait that needs no sleep, and nothing left behind.

## What you need

- An access key: sign in to the web app, open **Connect AI** (`/connect`) and make one. Put it in an environment variable such as `SIM_KEY`; never commit it. The key opens only the shops it made itself: nothing of other shops, of your account or of your keys.
- The API address, such as `http://127.0.0.1:4901`, in `SIM_URL`.
- Node 22 or newer and TypeScript. The file it uses imports nothing.

## One test

```ts
const shop = await openSimShop({ url: process.env.SIM_URL ?? "", key: process.env.SIM_KEY ?? "" }, "My test")
try {
    await shop.webhook("meta", "http://127.0.0.1:3000/webhooks/meta")
    await shop.act("meta", "messages", { profileId: "p-an", platform: "messenger", text: "Is room 2 free?" })
    // your app gets the webhook and answers; wait for the answer, at most 30 seconds
    await shop.until("meta", (now) => now.messages.some(({ to }) => to === "p-an"), 30)
} finally {
    await shop.close()
}
```

Connect your app with the keys of the shop: `await shop.connection("meta")` gives the address the vendor answers on and its settings.

## What holds

- Each shop has its own keys, data and webhook address, so two tests with a shop each may run at once. One access key holds at most 3 shops at once, within the 10 of a shared installation, or the 6 of its person where [each person has their own](./server.md#who-sees-what); past that the creation is refused with that reason. Close the shop in `finally`; a shop a red run left is listed by `GET /_sim/shops` with the same key and can be deleted.
- With a key, `/_sim` answers "not found" for any shop it did not make, and for the doors shared by everybody (clock, world, people, reset, scenarios). It may list the actions (`GET /_sim/actions`), read the log of one of its shops (`GET /_sim/log?shop=<id>`) and send a delivery of its shops again.
- Signed-in people see the shops a key made, and keep them when the key is revoked.
- The clock and the played people are shared by all shops and are not open to a key.
- A `read` names only the fields in `Outcomes`. For anything else use `data`, whose shape follows the vendor and may change.
- A wait fails with what the vendor held.

## The file

Copy `ext/docs/end-to-end/api-sim-test.ts` from the repository of api-sim into your tests. The end-to-end suite of api-sim imports that very file, so it works against the version you read about. `api-sim-app.ts` beside it shows the calls an app under test makes to a simulated vendor.
