# Stories

A story is something that really happens at a vendor, played step by step: a customer asks about stock on Zalo, your app gets the webhook, your app answers, the customer orders. One press plays it. The phone and the list **What your app got and sent** move along with it, so it suits both a quick look at your app and a demo for other people.

## Play one on the web

1. Open the Preview of a vendor, such as Zalo. The list **Stories** is in the column on the right; on a phone, open the app's side first. The page `/preview` has every vendor, and the stories that go across several.
2. Choose the speed. 3x shortens the pauses between two people; the time your app is given stays the same.
3. Press the play button. The phone turns to the customer of that story.

A story across vendors plays on the page you have open: the phone goes from Zalo to the customer's bank app, back to Zalo and on to Google, and **What your app got and sent** shows the webhooks of every vendor in it. The customer pays with the bank chosen in SePay's Preview, or Vietcombank when none is chosen. When it is over, press **Back to the list** to return to the phone of the vendor.

A shop plays one story at a time. Press **Stop** to end it early: what has happened stays in the data.

## Read the steps

| A step says | It means |
| --- | --- |
| Done, with a time | Your app did it, and took that long |
| Your app answered 500 | Your app got the webhook and answered with this status |
| Your app did not answer the webhook | There was no answer, or it came too late |
| Your app has not done this | The wait is over and your app made no such call |
| This webhook is off in the settings | The vendor does not send this event with the settings as they are |
| No app connected | The vendor has no webhook address, or no app asked for permission |
| No app connected, this is a sample answer | The simulator wrote it so that the story can go on |

A story plays to its end even when your app fails. A sample answer carries the badge **Sample answer** in the list, and appears only while no app is connected.

## The list

| Vendor | Id | Story |
| --- | --- | --- |
| Zalo | `zalo-order` | Asks about stock, then orders |
|  | `zalo-photo` | Sends a photo to ask for a style |
|  | `zalo-follow` | Follows the account and is greeted |
|  | `zalo-after-hours` | Writes when the shop is closed |
| SePay | `sepay-paid` | Scans the code and pays in full |
|  | `sepay-short` | Pays too little, then the rest |
|  | `sepay-twice` | Pays twice by mistake |
|  | `sepay-no-code` | Leaves out the order code |
|  | `sepay-resent` | The app fails and SePay sends again |
| Facebook and Instagram | `meta-comment` | Comments on a post, then a private chat |
|  | `meta-instagram` | Asks for the price on Instagram |
|  | `meta-complaint` | Complains, is answered, then rewrites |
| Telegram | `telegram-booking` | Opens the bot and books a visit |
|  | `telegram-buttons` | Presses a button in a message |
|  | `telegram-block` | Blocks the bot, then comes back |
| Google | `google-praise` | Praises with 5 stars |
|  | `google-complaint` | Gives 1 star, then changes it to 4 |
|  | `google-stars` | Leaves 3 stars without a word |
| TikTok | `tiktok-published` | Publishes a video and TikTok finishes it |
|  | `tiktok-rejected` | Publishes a video and TikTok refuses it |
|  | `tiktok-revoked` | The account owner removes the app |
| Across vendors | `across-zalo-order` | From a question on Zalo to praise on Google |
|  | `across-facebook-order` | From a Facebook comment to praise on Google |
|  | `across-hotel-stay` | Hotel: a booking, a deposit and its voucher |
|  | `across-car-deposit` | Car dealer: a price, a lead and a deposit |

## Good to know

- Once your app is connected it has to answer by itself: the simulator does not write for it. The two stories across vendors read the order code and the amount from what your app wrote, and pay exactly that.
- Google sends no webhook. Your app reads the reviews by itself, and the story waits up to 2 minutes. A person has one review per location, so when the story plays again the customer deletes the earlier one and writes a new one.
- Facebook and Instagram send webhooks only after your app has subscribed to the Page.
- A Telegram bot without a webhook that asks `getUpdates` again and again with a short wait may be taken for not connected. Give it a longer `timeout`.
- TikTok: the stories use direct posting. A video sent to the inbox as a draft brings no webhook that says it is published.
- To play again on clean data, put the vendor back to its sample data with `POST /_sim/reset`.

## Run one from a script

Get an access token as in [Control API](./control-api.md#sign-in-from-a-script), then `export TOKEN`.

| Method and path | Body or parameters | What it does |
| --- | --- | --- |
| `GET /_sim/scenarios` | `vendor` | The stories with their steps |
| `POST /_sim/scenarios/<id>/runs` | `{"shop"?, "profile"?, "speed"?: 1 \| 3}` | Plays one and answers the run with its `id` at once. While another plays you get 409 |
| `GET /_sim/scenarios/runs/<run>` | | How far it is |
| `GET /_sim/scenarios/runs` | `shop` | The runs, newest first |
| `DELETE /_sim/scenarios/runs/<run>` | | Stops it |

This script plays a story, prints each step and exits with 1 when your app missed one, so it works in CI:

```js
// story.mjs: node story.mjs zalo-order
const API = "http://127.0.0.1:4901/_sim"
const headers = { authorization: `Bearer ${process.env.TOKEN}`, "content-type": "application/json" }
const call = async (method, path, body) => {
  const answer = await fetch(`${API}${path}`, { method, headers, body: body && JSON.stringify(body) })
  if (!answer.ok) throw new Error(`${answer.status} ${await answer.text()}`)
  return answer.json()
}

const id = process.argv[2]
const story = (await call("GET", "/scenarios")).find((each) => each.id === id)
if (!story) throw new Error(`No story ${id}`)

let run = await call("POST", `/scenarios/${id}/runs`, { speed: 3 })
while (run.stage === "playing") {
  await new Promise((done) => setTimeout(done, 500))
  run = await call("GET", `/scenarios/runs/${run.id}`)
}

run.steps.forEach((step, index) => {
  const { title } = story.steps[index]
  if (title) console.log(step.stage, title.en, step.durationMs ?? "", step.reason ?? "")
})
const isDone = run.stage === "finished" && run.steps.every((step) => step.stage === "done")
process.exit(isDone ? 0 : 1)
```

To follow along as things change instead of asking again, read the stream `GET /_sim/stream`: each step is a `scenario` frame.

An AI assistant can play a story over [MCP](./mcp.md) with `play_scenario`.
