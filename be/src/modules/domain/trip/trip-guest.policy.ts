import { vendorCrypto } from "@starci/vendor-crypto"

const IV_CHARS = 16

/** The two fields of a guest, wherever they stand in plain or JSON-escaped text. */
const GUEST_FIELD = /guest(?:Phone|Email)\\*"\s*:\s*\\*"([^"\\]+)/g

const trip = vendorCrypto({
    vendor: "Trip.com",
    reason: "the guestPhone and guestEmail fields of a booking",
    docs: "https://connect.trip.com/doc/trip?version=2.1&id=669",
})

/**
 * Trip.com's field encryption in the JSON API: AES-CBC, the key the 32 hex characters of MD5 of the API user name, the IV
 * the last 16 of them, the answer in base64. Texts are read as UTF-8, which Trip.com does not say.
 */
export const tripEncrypted = (text: string, userName: string): string => {
    const key = trip.md5(userName).toString("hex")
    return trip.encryptAesCbc({ key, iv: key.slice(-IV_CHARS), data: text }).toString("base64")
}

/**
 * The phone and e-mail values in a text. The key comes from a user name, so the encrypted form keeps nothing secret: the
 * engine masks either form as it does a secret.
 */
export const tripGuestSecrets = (text: string): Array<string> =>
    [...text.matchAll(GUEST_FIELD)].flatMap((found) => found[1] ?? [])
