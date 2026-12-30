# Booking.com

Simulates a part of the Booking.com Connectivity APIs: the token, guest messages, guest reviews with replies, reservations with their acknowledgement, and the Connectivity Notification Service. The sample holds one property with three reservations, two past reviews and one unanswered guest message.

Local address: `http://127.0.0.1:4922`. Public: `https://booking.api-sim.starci.org`.

The real APIs stand on three hosts; here all share one address and keep their paths:

| Real host                                  | Paths                                           |
| ------------------------------------------ | ----------------------------------------------- |
| `connectivity-authentication.booking.com`  | `/token-based-authentication/exchange`          |
| `supply-xml.booking.com`                   | `/messaging/...`, `/review-api/...`             |
| `secure-supply-xml.booking.com`            | `/hotels/ota/...`, `/hotels/xml/reservations`   |

## Real keys

A real integration needs Booking.com to take you on as a connectivity provider and to certify each API. On 30/12/2026 Booking.com said it takes no new connectivity providers for now. The simulator needs none of that: its keys are made up and open nothing outside it.

## Settings

Open **Booking.com** in the menu, choose the **Settings** tab, change the values and press **Save settings**.

| Key                                              | Default   | Meaning                                                                     |
| ------------------------------------------------ | --------- | --------------------------------------------------------------------------- |
| `clientId`, `clientSecret`                       | generated | Trade them for a token                                                      |
| `webhookUrl`                                     | empty     | Where notifications go                                                      |
| `notificationAuth`                               | `oauth`   | `oauth`: the simulator first asks your token URL; `basic`: a Basic header   |
| `tokenUrl`                                       | empty     | Your token URL, for `oauth`                                                 |
| `notificationClientId`, `notificationClientSecret` | generated | What the simulator sends to your token URL, or in the Basic header          |
| `strictAck`                                      | `false`   | An acknowledgement must carry the response token too                        |

The property id is in every answer and on the page; each shop has its own property, keys and data.

## Token

```sh
curl http://127.0.0.1:4922/token-based-authentication/exchange \
  -H 'content-type: application/json' -d '{"client_id":"<clientId>","client_secret":"<clientSecret>"}'
```

The answer is `{"jwt","ruid"}`; `application/xml` works as well. A token lives one hour, there is no refresh, and at most 30 are given in an hour. Send it as `Authorization: Bearer <jwt>`.

## Calls

| Call                                                                 | Notes                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------ |
| `GET /messaging/properties/{property}/conversations`                 | 50 a page (`page_id`), each with its latest message          |
| `GET .../conversations/{id}`, `GET .../conversations/type/{type}`    | The second takes `conversation_reference`                    |
| `POST .../conversations/{id}`                                        | `{"message":{"content":"..."}}`                              |
| `GET /messaging/messages/latest`, `PUT /messaging/messages`          | The queue of guest messages; `number_of_messages` removes    |
| `GET /review-api/properties/{property}/reviews`                      | `from_date`, `limit`, `cursor` in `meta.next_page`           |
| `GET` and `POST .../reviews/{id}`, `GET .../score`                   | `POST` takes `{"reply":"..."}`                               |
| `GET` and `POST /hotels/ota/OTA_HotelResNotif`                       | New reservations, and their acknowledgement                  |
| `GET` and `POST /hotels/ota/OTA_HotelResModifyNotif`                 | Changes and cancellations, and their acknowledgement         |
| `POST /hotels/xml/reservations`                                      | The B.XML pull, without acknowledgement                      |

`Accept-Version` `1.2` adds the message type, its attributes and the guest's name, `1.3` the redaction mark. XML that declares a document type or an entity of its own is refused.

A reservation stays in its queue until it is acknowledged. After 30 minutes without that, its fallback e-mail counts as sent.

## Notifications

`MESSAGING_API_NEW_MESSAGE` and `ACCSEC_PARTNER_PHISHING`, as JSON by POST. Nothing is sent for a reservation or a review: your app polls them.

With `oauth`, the simulator posts `grant_type=client_credentials` with the two notification values to your token URL, takes `access_token` from the answer and sends the notification with it as a Bearer. Only 200 counts as taken.

## Preview

Open **Booking.com**, tab **Preview**: the hotel app in a phone, and the **Guest** side on the switch. The side column books a room; changing the nights, cancelling, reviewing and approving a reply stand under **Other jobs** for the open booking or review. The app you are testing answers through its calls; a person of the property can also write to a guest or reply to a review on the phone, and your app reads that back. A greyed entry is not in the simulation.

## Actions

Scripts use `POST /_sim/booking/<name>`:

| Name            | Body                                                        | What it does                          |
| --------------- | ----------------------------------------------------------- | ------------------------------------- |
| `book`          | `{"profileId", "daysAhead"?, "nights"?}`                    | A guest books                         |
| `change`        | `{"reservationId", "nights"}`                               | A guest changes the number of nights  |
| `cancel`        | `{"reservationId"}`                                         | A guest cancels                       |
| `messages`      | `{"reservationId", "text", "topic"?}`                       | A guest writes                        |
| `flag-phishing` | `{"messageId"}`                                             | A message is flagged and loses its words |
| `reviews`       | `{"reservationId", "score", "headline"?, "positive"?, "negative"?}` | A guest reviews               |
| `approve-reply` | `{"reviewId"}`                                              | The property's reply is approved      |
| `answer-guest`  | `{"reservationId", "text"}`                                 | The property writes by hand in the app |
| `answer-review` | `{"reviewId", "text"}`                                      | The property replies to a review      |

## Where each part comes from

Read on 30/12/2026 at [developers.booking.com](https://developers.booking.com/connectivity/docs): token-based authentication, the Messaging API, the Review API, the Reservations API and the Connectivity Notification Service. Nothing was checked against the real Booking.com.

## Assumptions

The documentation is silent or disagrees with itself here, and api-sim picks one behaviour. Do not build on it:

- The error body of messaging and reviews: the usual envelope with a filled `errors`.
- A reply stands in the field `reply`, shows after the action `approve-reply`, and a review with scores only answers 400.
- `ResStatus` `Modified` or `Cancelled` tells a change from a cancellation in OTA XML; an empty queue is the root with an empty list.
- `last_change` is read as UTC.
- A conversation turns `read_only` when the time to send is over, and sending then answers 403.
- The retries of a notification (after 1, 5 and 30 minutes) and its time limit of 10 seconds.
- The token is not really signed, and there is no key list for it.
- A guest's e-mail address ends in `guest.example.test`.
- On Preview prices are in VND; the calendar opens on today (Vietnam time) and "Check-ins", "Stay-overs" and "Check-outs" count the bookings of the chosen day that are not cancelled.
- A message or a review reply typed on the phone: `/messages/latest` holds what the property wrote too, and no notification is sent for it.
- The forms for changing the nights and for reviewing are api-sim\'s own inside the frame of the app, not screens of Booking.com.

## Missing

The XML namespace: an answer api-sim begins carries none, and the answer to an acknowledgement repeats the one your app sent.

Message search, tags and attachments, the reservations summary, the signing of notifications (announced for 2027), payment notifications, card data, rooms, rates, availability, content and promotions. No screens imitate Booking.com.
