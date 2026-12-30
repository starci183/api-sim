# Agoda

A simulation of part of Agoda's API for connectivity providers: the OAuth token, guest messages with their push, the three XML calls that read bookings and the note that says a booking changed. The sample data holds one hotel (property ID `5550001`) with one booking and one unread message.

Address on your machine: `http://127.0.0.1:4923`. Public copy: `https://agoda.api-sim.starci.org`. The real API is at `supply.agoda.com`; the paths are the same here.

## Real keys

To connect to the real Agoda you must be accepted as a technology partner and pass certification. The simulator needs none of that: its keys are generated and open nothing outside. Agoda also has an older sign-in with an API key; api-sim does OAuth only.

## Settings

Open **Agoda** in the side bar, choose **Settings**, change a value and save.

| Key                                | Default   | Meaning                                                               |
| ---------------------------------- | --------- | --------------------------------------------------------------------- |
| `clientId`, `clientSecret`         | generated | Traded for a token                                                    |
| `webhookUrl`                       | empty     | Receives the message pushes                                           |
| `hookTokenUrl`                     | empty     | Your token URL; the simulator asks a token here before a message      |
| `hookClientId`, `hookClientSecret` | empty     | Sent to your token URL                                                |
| `bookingHintUrl`                   | empty     | Receives the XML note that a booking changed                          |

Every shop has its own hotel, keys and data. The hotel's name, photo, address and id (`propertyId`, `5550001` at the sample shop; used in paths and XML) are the shop's account at Agoda: set them in the **Settings** tab, the shop API or the world file (`places.agoda`).

## Token

```sh
curl http://127.0.0.1:4923/token-based-authentication/v2/exchange \
  -d grant_type=client_credentials -d client_id=<clientId> -d client_secret=<clientSecret>
```

Send `Authorization: Bearer <access_token>`. A token lives one hour.

## Messages

Paths start with `/api/v1/messaging/properties/{propertyId}`.

| Call                                                          | Note                                      |
| ------------------------------------------------------------- | ----------------------------------------- |
| `GET /conversations`                                          | 50 per page (`page_id`)                   |
| `GET /conversations/{id}`                                     | The messages of a thread, paged           |
| `GET /conversations/type/reservation?conversation_reference=` | The thread of a booking                   |
| `POST /conversations/{id}`                                    | `{"message":{"content":"..."}}`, gives 202 |
| `PUT /conversations/{id}/read`                                | Marks it read, gives 204                  |

A thread is `read_only` from 14 days after departure.

## Bookings

`POST /api` with an XML body and the bearer token.

| `<request type>` | Call              | Limits                                  |
| ---------------- | ----------------- | --------------------------------------- |
| `3`              | GetBookingList    | 90 days a call, nothing over 740 days old |
| `9`              | GetBookingList V2 | 60 minutes a call                       |
| `4`              | GetBookingDetail  | One hotel, at most 50 booking ids       |

The API has no call to acknowledge a booking: the hotel does it on the partner portal, here the action `acknowledge`.

## Pushes

Two kinds, neither signed:

- A new message of the guest or of Agoda: JSON with `metadata.type` `MESSAGING_API_NEW_MESSAGE`, to `webhookUrl`. With `hookTokenUrl` set, the simulator asks a token first and sends `Authorization: Bearer`.
- A booking made, changed or cancelled: XML, to `bookingHintUrl`. Your app answers `<result><success/></result>`.

A 2xx answer without `<errors` counts as received. Otherwise it is sent again 15, 30 and 45 seconds after the first try.

## Actions

Open **Agoda**, tab **Preview**: the hotel app (YCS) in a phone, with its home, the reservations list and record, and guest messages. A booking, its change, its cancellation and a guest's message are made in the column beside it; acknowledging, writing to the guest and filtering the reservations are done in the phone. What is not played stands greyed. The thread, the record and the empty states are composed from the neighbouring screens and the web version. A script calls `POST /_sim/agoda/<name>`:

| Name          | Body                                              | What happens                |
| ------------- | ------------------------------------------------- | --------------------------- |
| `book`        | `{"profileId", "arrival"?, "nights"?, "adults"?}` | A guest books               |
| `change`      | `{"bookingId", "arrival"?, "nights"?, "adults"?}` | The guest changes a booking |
| `cancel`      | `{"bookingId"}`                                   | The guest cancels           |
| `acknowledge` | `{"bookingId"}`                                   | The hotel acknowledges      |
| `messages`    | `{"bookingId", "text", "sender"?}`                | The guest, Agoda or a person of the hotel writes |

## Sources

Agoda's partner documentation, read on 30 December 2026. Nothing here was compared with the real Agoda.

## Assumptions

The documents do not settle these points and api-sim picked one way. Do not rely on them:

- A message a person of the hotel writes in the app is in the thread your app reads. Agoda does not say whether it is also pushed; api-sim pushes nothing for it.
- The token request is the RFC 6749 form; so is the shape of its errors.
- An expired token gets 401 from messaging and 403 from XML. Both take the same token.
- The shape of an XML error and code `9001` for refusals the documents do not number; the `status` attribute that filters a booking list.
- The retry times of the message push (taken from the booking note) and the 5 second time limit.
- Prices, room type and rate plan of the sample data are invented.

## Missing

Attachments, sign-in with an API key, rate limits, the IP allow list, rooms, rates, availability, content, promotions and payments. No guest reviews: no document was found. No screen imitates Agoda.
