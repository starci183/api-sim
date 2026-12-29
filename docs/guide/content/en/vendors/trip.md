# Trip.com

Simulates Trip.com hotel connectivity, the JSON "Trip.com API" 2.1: a guest books, changes, cancels and writes; the hotel answers, confirms and reports check-in. The sample hotel `SIM-H1` carries the shop's name and has two rooms `DLX` and `TWN`, one confirmed booking `880000100` and the answering account `frontdesk.sim`.

Local address: `http://127.0.0.1:4924`. Public: `https://trip.api-sim.starci.org`.

A real partner needs a business agreement and Trip.com's approval. There is no self sign-up.

## Setup

Open **Trip.com** in the menu, tab **Settings**. The **webhook address** is where the app takes every call of Trip.com. To use one address per kind, fill the extra address fields.

| Key                                                  | Meaning                                                           |
| ---------------------------------------------------- | ----------------------------------------------------------------- |
| `partnerCode`                                        | The partner `Code`; it decides which shop a call belongs to       |
| `accountName`, `accountPassword`                     | The app sends `Authorization` = hex SHA-256 of `name:password`    |
| `callbackAuth`                                       | How Trip.com identifies itself to the app: `code`, `basic`, `none` |
| `appUsername`, `appPassword`                         | The credentials the app gave Trip.com                             |
| `bookingUrl`, `modifyUrl`, `cancelUrl`, `messageUrl` | Own address per kind; empty uses the webhook address              |

## Calls the app makes

All are `POST`, JSON, with the headers `Code` and `Authorization`.

| Path                                    | Does                                     |
| --------------------------------------- | ---------------------------------------- |
| `/static/im/v2/sendHotelInstantMessage` | Answer a guest (text, image, card)       |
| `/static/im/v2/createImChatGroup`       | The hotel opens a chat about a booking   |
| `/static/im/v2/setHotelImAccounts`      | Bind or unbind answering accounts (10)   |
| `/order/v2/json/reservationInfoNotify`  | Report a booking, confirmation number    |
| `/order/v2/json/bookingAuditNotify`     | Report check-in and check-out (5 rows)   |

A refusal is `status: "Failed"` with a `code` (`CB0001`, `CB1001`, `CB1005`, `CB1007`, `CB1008`, `BM000007`, `BM000010`, `BM000012`, `BM000015`, `BM000018`, `BM000020`, `BM000021`), HTTP 200.

## Calls the simulator makes

`bookingCreateRQ`, `bookingModifyRQ` (`SoftModify`, `HardModify`), `bookingCancelRQ`, `sendGuestInstantMessage`. A booking carries the guest's phone and e-mail (`guestPhone`, `guestEmail`) encrypted, as Trip.com sends them. No card and no identity number is sent.

A guest's cancel is a request: the booking stands until the app answers `Cancelled` (at once, or later by `reservationInfoNotify` with `requestType` 2 after answering `Pending`); `Failed` and `Rejected` keep it.

To read them: take the MD5 of the API user name (**Account name** in the setup) as 32 lower-case hex characters. Those characters, as bytes, are the AES-256 key; the last 16 of them are the IV. Decode the field from base64 and decrypt it with AES-CBC and PKCS5 padding. The key comes from a user name, so this hides nothing: treat both fields as personal data. The log here masks them.

HTTP 200 with a JSON `status` counts as received. The answer is shown under **Your app received**.

## Actions

| Action `POST /_sim/trip/<name>` | Body                                                                        |
| ------------------------------- | --------------------------------------------------------------------------- |
| `book`                          | `{"profileId", "roomTypeCode"?, "nights"?, "rooms"?, "adults"?, "remark"?}` |
| `change`                        | `{"reservationId", "hard"?, "nights"?, "remark"?}`                          |
| `cancel`                        | `{"reservationId", "penalty"?, "outsidePolicy"?}`                           |
| `repeat`                        | `{"reservationId"}`                                                         |
| `messages`                      | `{"profileId", "text"?, "reservationId"?}`                                  |
| `close-chat`                    | `{"chatGroupId"}`                                                           |

## Assumptions

Trip.com documents none of these; the simulator chose:

- `Authorization` is lower-case hex with no prefix.
- How Trip.com identifies itself to the app is not described, hence `callbackAuth`. There is no signature.
- Timeout, retry schedule (1, 5, 15 minutes) and HTTP statuses.
- The guest's phone and e-mail are read as UTF-8 before they are encrypted.
- A chat the hotel opened expires after 24 hours; chats may be opened until 18:00 (UTC+7) on the third day after check-out.

## Missing

- The app's answer to a booking, a change or a cancel sets the status, `supplierReservationId` and `hotelConfirmationNo` of the booking; `reservationInfoNotify` sets them later.
- Guest pictures, the `OnHold` and `Commit` flow.
- A message the hotel types in eBooking: the pages read do not say the app is told of it, so the writing row on the Preview is greyed.
- Guest reviews: this API has no call to read or answer them.
- No call lists bookings or messages: none is documented.
- Content, rates, availability, promotions, contracting and the XML APIs.
