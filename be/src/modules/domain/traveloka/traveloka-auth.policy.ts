import { timingSafeEqual } from "node:crypto"

/** The user name and password of an HTTP Basic header. */
export interface TravelokaBasic {
    /** The user name, empty when the header holds none. */
    readonly username: string
    /** The password. */
    readonly password: string
}

/** Reads an `Authorization: Basic` header. */
export const basicOf = (header: string): TravelokaBasic => {
    const [scheme, encoded = ""] = header.split(" ")
    const text = scheme === "Basic" ? Buffer.from(encoded, "base64").toString("utf8") : ""
    const colon = text.indexOf(":")
    return colon < 0
        ? { username: "", password: "" }
        : { username: text.slice(0, colon), password: text.slice(colon + 1) }
}

/** The `Authorization` value of a user name and password. */
export const basicHeader = (username: string, password: string): string => {
    const pair = `${username}:${password}`
    return `Basic ${Buffer.from(pair).toString("base64")}`
}

/** Whether two secrets are equal, without telling where they differ; an empty one equals nothing. */
export const travelokaSame = (given: string, kept: string): boolean => {
    const left = Buffer.from(given)
    const right = Buffer.from(kept)
    return left.length > 0 && left.length === right.length && timingSafeEqual(left, right)
}
