# Traveloka

Simulates Traveloka accommodation connectivity ("Traveloka Connect"), OpenTravel XML: the app pushes availability, Traveloka sends bookings, changes and cancellations and asks whether a room is free. The sample hotel `SIM-H1` carries the shop's name and has rooms `501` (rate plan `9001`) and `502` (rate plan `9002`).

Local address: `http://127.0.0.1:4925`. Public: `https://traveloka.api-sim.starci.org`.

A real partner applies, is approved by Traveloka and signs an NDA before it gets staging credentials.

## Setup

Open **Traveloka** in the menu, tab **Settings**. The **webhook address** is where the app takes bookings.

| Key                          | Meaning                                                      |
| ---------------------------- | ------------------------------------------------------------ |
| `username`, `password`       | The Basic credentials the app sends; they decide the shop    |
| `providerId`                 | `{provider}` in the path                                     |
| `appUsername`, `appPassword` | Basic that Traveloka sends the app; empty name sends none    |
| `availabilityUrl`            | Own address for the availability check; empty uses webhooks  |

## Calls the app makes

`POST` XML with `Authorization: Basic`, under `/accom/v1/xml/opentravel/{provider}/`.

| Path                                        | Root                    | Does                             |
| ------------------------------------------- | ----------------------- | -------------------------------- |
| `ari/:ping`                                 | `OTA_PingRQ`            | Ping                             |
| `ari/accom-rooms/:get`                      | `OTA_HotelAvailRQ`      | Rooms and rate plans             |
| `ari/accom-availability-restrictions/:push` | `OTA_HotelAvailNotifRQ` | Rooms left and closures          |

Errors come in `<Errors>` with `Type` and `Code` (`13/15`, `13/135`, `13/249`, `13/320`, `13/321`, `13/392`, `13/402`, `13/404`, `4/175`, `12/448`), HTTP 200; a wrong user is 401. A push with one wrong row stores none. A `RestrictionStatus` needs both `Restriction` (`Master`, `Arrival` or `Departure`) and `Status` (`Open` or `Close`), else the push is refused with `13/320`. After a push a traveller cannot book a closed night or more rooms than are left.

## Calls the simulator makes

`OTA_HotelResNotifRQ` with `ResStatus` `Commit`, `Modify`, `Cancel`, and `OTA_HotelAvailRQ` when a traveller looks at a room. The app answers HTTP 200 with XML holding `Success` or `Errors`; the booking keeps whether the app took it, the error code and the app's own booking number.

## Actions

| Action `POST /_sim/traveloka/<name>` | Body                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| `book`, `check-availability`         | `{"profileId", "roomTypeCode"?, "nights"?, "rooms"?, "adults"?, "request"?}` |
| `change`                             | `{"bookingId", "nights"?, "request"?}`                                       |
| `cancel`, `repeat`                   | `{"bookingId"}`                                                              |

## Assumptions

- The method is `POST`; HTTP statuses (200 with `Errors`, 401 on a wrong Basic).
- How Traveloka identifies itself to the app is not documented: Basic when set, no signature.
- Timeout and retry schedule (1 and 5 minutes).
- The nesting of the availability check; bare XML, no SOAP envelope.
- The `Restriction` values `Arrival` and `Master`.

## Missing

- Traveloka has no guest messages or reviews, and no call that lists bookings.
- Rate and content pushes, payment notification and card data.
- The synchronous flow (check, then send the booking by the answer): they are two separate actions.

- The messages the simulator sends to the app carry no OpenTravel namespace (`xmlns`); an answer carries back the namespace the app sent.
