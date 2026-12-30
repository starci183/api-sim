# Expedia

A simulation of what Expedia Group documents for lodging connectivity partners (Expedia, Hotels.com and their other brands): the OAuth token, the parts of the Lodging Supply GraphQL API for reservations, messages, reviews and notifications, and the signed notifications. The older XML Booking Retrieval is not simulated: it is closed to new partners. The sample data holds one hotel (property ID `12345678`) with six reservations, one message thread and three reviews.

Address on your machine: `http://127.0.0.1:4926`. Public copy: `https://expedia.api-sim.starci.org`. The real API is at `api.expediagroup.com` (sandbox: `api.sandbox.expediagroup.com`); the paths are the same here.

## Real keys

To connect to the real Expedia you must be accepted as a connectivity partner. The simulator needs none of that: its keys are generated and open nothing outside.

## Settings

Open **Expedia** in the side bar, choose **Settings**, change a value and save.

| Key             | Default   | Meaning                                                                 |
| --------------- | --------- | ----------------------------------------------------------------------- |
| `clientId`      | generated | The API key, traded for a token                                         |
| `clientSecret`  | generated | The API secret                                                          |
| `webhookUrl`    | empty     | Receives every notification while your app has registered no callback   |
| `apiKey`        | generated | The `api-key` header of those notifications                             |
| `signingSecret` | generated | Signs those notifications                                               |

The hotel's name, photo, address and id (`propertyId`) are the shop's account at Expedia: set them in the **Settings** tab, the shop API or the world file (`places.expedia`).

## Token

Source: [Getting started](https://connectivityportal.expediagroup.com/documentation/expedia/getting_started).

```sh
curl http://127.0.0.1:4926/identity/oauth2/v3/token \
  -u <clientId>:<clientSecret> -d grant_type=client_credentials
```

The answer is `access_token`, `token_type` `bearer`, `expires_in` `1799` and `scope`. Send `Authorization: Bearer <access_token>`.

## GraphQL

`POST /supply/lodging/graphql` with `{"query", "variables", "operationName"}`; every answer of a running request carries a `transaction-id` header. Source: [Getting started](https://connectivityportal.expediagroup.com/documentation/expedia/getting_started).

A request without a living token gets `401` without a body. A syntax error gets `400` and `GRAPHQL_PARSE_FAILED`; a query the schema refuses gets `200` and `GRAPHQL_VALIDATION_FAILED`; a refused operation gets `200` with `errors[].extensions.code`. Source: [Error handling](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/error_handling).

### Reservations

Sources: [introduction](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/intro), [`property`](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/property_query), [`reservations`](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/reservations_query), [`reservation`](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/reservation_query); each mutation has its page beside them.

- `property(id, idSource)` with `reservations(filter, pageSize, after)`, and `reservation(id)`.
- Filters narrow each other. Pages are ordered by creation time; asked by id a page holds at most 25.
- Reservations are kept from 465 days back to 500 days ahead.
- Mutations: `confirmReservationNotification`, `cancelReservation`, `cancelReservationReconciliation`, `changeReservationReconciliation`, `refundReservation`, `markTravelerAsCheckedIn`, `markGuestCreditCardAsInvalid`, `resolveTravelerCancellationWaiverRequest`, `replayUndeliveredNotifications`.

### Messages

Source: [Messaging](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/messaging/intro) and its reference pages.

- `message`, `messageThread`, `property.messageThreads` and `property.messages` (ranges of at most 30 days, at most a year back).
- `sendMessage`. A message of the property is `IN_REVIEW`, then `ACCEPTED`.

### Reviews

Sources: [Reviews](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/intro), [`reviews`](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/reference/reviews_query), [`aggregatedReviews`](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/reference/aggregatedReviews_query), [`setReviewResponse`](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/reference/setReviewResponse_mutation).

- `property.reviews` returns approved reviews only; `property.aggregatedReviews` returns scores by brand.
- `setReviewResponse` is taken once, or again after a rejection.

## Notifications

Source: [Notification service](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/notifications/intro) and its reference pages.

Register with `createNotificationCallbackConfig` and `subscribeNotificationEventType`; `update…`, `delete…`, `unsubscribe…`, `refreshNotificationCallbackConfigSecret`, `sendTestNotification`, `notificationProfile`, `notificationEventTypes` and `undeliveredNotifications` work too. An app that registered nothing gets every event at `webhookUrl`.

The body is `{"event_name", "creation_time", "notification_id", "payload"}`. Headers:

| Header                             | Value                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `api-key`                          | The key of the callback configuration                                  |
| `x-eg-notification-timestamp`      | Milliseconds since 1970                                                |
| `x-eg-notification-signature-v2`   | `sha256=` and the Base64 HMAC-SHA256 of `timestamp.body`               |

While a former secret still lives, the signature holds the new and the old value, comma between them. Answer `200` within the `requestTimeoutSeconds` of the callback configuration (1 to 10; 10 when you give none, and for `webhookUrl`).

Events sent: `ReservationNotificationEvent` (with `confirmation_token` and `action_type` `BOOKED`, `MODIFIED` or `CANCELLED`), `ReservationCancelWaiverRequested`, `ReservationCancelWaiverResolved`, `MessageThreadCreated`, `MessageReceived`, `MessageAttributesUpdated`, `GuestReviewSubmitted`, `ReviewsApproved`, `ReviewsManagementResponseApproved`, `ReviewsManagementResponseRejected`.

## Actions

Open **Expedia**, tab **Preview**: the property's reservations, guest messages and reviews, each with what may be done to it. It is a neutral screen, not a picture of Expedia's own tools. A script calls `POST /_sim/expedia/<name>`:

| Name                                          | Body                                                                  | What happens                          |
| --------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------- |
| `book`                                        | `{"profileId", "arrival"?, "nights"?, "adults"?, "businessModel"?}`   | A guest books                         |
| `modify`                                      | `{"reservationId", "arrival"?, "nights"?, "adults"?}`                 | The guest changes a reservation       |
| `cancel`, `request-waiver`                    | `{"reservationId"}`                                                   | The guest cancels, or asks a waiver   |
| `confirm`, `check-in`                         | `{"reservationId"}`                                                   | A person of the hotel does it         |
| `message`                                     | `{"reservationId", "text", "sender"?}` (`traveler`, `property`)       | Someone writes                        |
| `review`                                      | `{"reservationId", "rating", "title", "text"}`                        | The guest reviews a finished stay     |
| `approve-review`, `respond`                   | `{"reviewId"}`, `{"reviewId", "text"}`                                | Expedia approves; the hotel answers   |
| `moderate-response`                           | `{"reviewId", "decision"}` (`approve`, `reject`)                      | Expedia decides on the answer         |

## Sources

The pages above, of Expedia Group's partner documentation, read on 30 December 2026. Nothing here was compared with the real Expedia or its sandbox.

## Assumptions

The documents do not settle these points and api-sim picked one way. Do not rely on them:

- The shape of the errors of the token service is that of RFC 6749.
- The signature's secret is used as UTF-8 text, and `sha256=` stands before the whole list of values.
- One retry schedule serves every event: 60, 120, 240 and so on up to 3840 seconds. The documentation gives each event family its own.
- The connectivity `GET` sent after a callback is created is not sent.
- `supplierId` and the `SUPPLIER` reservation id are your confirmation code once you gave one, else the Expedia id.
- A property is named by its Expedia id only; `idSource` `SUPPLIER` is refused as documented.
- A test notification is signed with the keys of the subscribed callback; its outcome is `SUCCESS` for `200` only.
- Prices, commission, tax, the cancellation policy and the payment token of the sample are invented.
- The id of a property is taken to be 3 to 10 digits.
- A review holds one score, `overall`, and belongs to the brand `EXPEDIA`.

## Missing

The XML Booking Retrieval, attachments (a separate REST service), rate limits, the sandbox's own test data, rates, availability, content, promotions and images. Only the fields of the schema that the pages above name are answered; a query for another one is refused by the schema.
