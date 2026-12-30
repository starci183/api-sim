import { isRecord } from "@modules/platform/primitives"
import type { SimulationResponse, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { GoogleLocation, GoogleState } from "./google.contracts"
import { googleOk } from "./google-answer.policy"
import {
    accountOf,
    businessForbidden,
    businessInvalid,
    businessRoute,
    locationsOf,
    pageSizeOf,
} from "./google-business.policy"
import type { GoogleWork } from "./google-route.policy"
import { GOOGLE_BUSINESS_HOSTS, GOOGLE_SCOPES } from "./google.templates"

const ACCOUNT_PAGE = { usual: 20, most: 20 }
const LOCATION_PAGE = { usual: 10, most: 100 }
const TYPE_FILTER = /^type\s*=\s*"?([A-Z_]+)"?$/

/** The fields of a location a `readMask` may name; the simulator keeps the first five. */
const LOCATION_FIELDS: ReadonlySet<string> = new Set([
    "name",
    "title",
    "languageCode",
    "phoneNumbers",
    "storefrontAddress",
    "storeCode",
    "categories",
    "websiteUri",
    "regularHours",
    "specialHours",
    "serviceArea",
    "labels",
    "adWordsLocationExtensions",
    "latlng",
    "openInfo",
    "metadata",
    "profile",
    "relationshipData",
    "moreHours",
    "serviceItems",
])

/** The one account of the caller; Google leaves an empty list out, so an app that asks for another kind gets `{}`. */
const listAccounts: GoogleWork = ({ query }, _context, caller) => {
    if (pageSizeOf(query.get("pageSize"), ACCOUNT_PAGE) === null) return businessInvalid("Invalid page size.")
    // there is one page only, so no token was ever given out
    if (query.get("pageToken")) return businessInvalid("Invalid page token.")
    const filter = query.get("filter") ?? ""
    const type = filter === "" ? "PERSONAL" : TYPE_FILTER.exec(filter)?.[1]
    if (type === undefined) return businessInvalid("Invalid filter: only type can be filtered by.")
    // a parent is an organization or a group, and nobody here has one
    if (type !== "PERSONAL" || query.get("parentAccount")) return googleOk({})
    return googleOk({
        accounts: [
            {
                name: `accounts/${accountOf(caller)}`,
                accountName: caller.profile.name,
                type: "PERSONAL",
                verificationState: "UNVERIFIED",
                vettedState: "NOT_VETTED",
            },
        ],
    })
}

const locationResource = (location: GoogleLocation): Record<string, unknown> => ({
    name: `locations/${location.id}`,
    title: location.title,
    languageCode: "vi",
    // as in every Google answer, what is empty is left out
    ...(location.phone === "" ? {} : { phoneNumbers: { primaryPhone: location.phone } }),
    ...(location.street === "" && location.city === ""
        ? {}
        : {
              storefrontAddress: {
                  regionCode: "VN",
                  languageCode: "vi",
                  ...(location.city === "" ? {} : { administrativeArea: location.city }),
                  ...(location.street === "" ? {} : { addressLines: [location.street] }),
              },
          }),
})

/** The paths a mask names, or null when it is missing or starts at a field a location does not have. */
const maskOf = (readMask: string | null): ReadonlyArray<ReadonlyArray<string>> | null => {
    const paths = (readMask ?? "").split(",").map((path) => path.trim().split("."))
    return paths.every(([field]) => LOCATION_FIELDS.has(field ?? "")) ? paths : null
}

/** What the paths leave of a message: a whole field, or only the fields inside it that were named. */
const pick = (
    message: Readonly<Record<string, unknown>>,
    paths: ReadonlyArray<ReadonlyArray<string>>,
): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(message).flatMap(([field, value]): ReadonlyArray<readonly [string, unknown]> => {
            const named = paths.filter((path) => path[0] === field).map((path) => path.slice(1))
            if (named.some((rest) => rest.length === 0)) return [[field, value]]
            const inside = isRecord(value) ? pick(value, named) : {}
            return Object.keys(inside).length === 0 ? [] : [[field, inside]]
        }),
    )

const masked = (location: GoogleLocation, mask: ReadonlyArray<ReadonlyArray<string>>): Record<string, unknown> =>
    pick(locationResource(location), mask)

const noMask = (): SimulationResponse =>
    businessInvalid("Invalid readMask: it is required and names fields of a location, separated by commas.")

const listLocations: GoogleWork = ({ params, query }, context, caller) => {
    if (params.accountId !== "-" && params.accountId !== accountOf(caller)) return businessForbidden()
    const mask = maskOf(query.get("readMask"))
    if (!mask) return noMask()
    if (query.get("filter") || query.get("orderBy"))
        return businessInvalid("The simulator does not support filter and orderBy on locations.")
    const size = pageSizeOf(query.get("pageSize"), LOCATION_PAGE)
    if (size === null) return businessInvalid("Invalid page size.")
    const all = locationsOf(context, caller)
    // the token is the id of the last location the app was given
    const given = query.get("pageToken") ?? ""
    const before = all.findIndex((location) => location.id === given)
    if (given !== "" && before === -1) return businessInvalid("Invalid page token.")
    const page = all.slice(before + 1, before + 1 + size)
    const last = page.at(-1)
    return googleOk({
        ...(page.length === 0 ? {} : { locations: page.map((location) => masked(location, mask)) }),
        ...(last && last !== all.at(-1) ? { nextPageToken: last.id } : {}),
    })
}

const getLocation: GoogleWork = ({ params, query }, context, caller) => {
    const location = locationsOf(context, caller).find((candidate) => candidate.id === params.locationId)
    if (!location) return businessForbidden()
    const mask = maskOf(query.get("readMask"))
    return mask ? googleOk(masked(location, mask)) : noMask()
}

/** The accounts of a person and the locations in them: the first two calls of an app that reads reviews. */
export const GOOGLE_LOCATION_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    businessRoute(
        {
            quotaOf: GOOGLE_BUSINESS_HOSTS.accounts,
            method: "GET",
            pattern: "/v1/accounts",
            scopes: GOOGLE_SCOPES.business,
        },
        listAccounts,
    ),
    businessRoute(
        {
            quotaOf: GOOGLE_BUSINESS_HOSTS.locations,
            method: "GET",
            pattern: "/v1/accounts/:accountId/locations",
            scopes: GOOGLE_SCOPES.business,
        },
        listLocations,
    ),
    businessRoute(
        {
            quotaOf: GOOGLE_BUSINESS_HOSTS.locations,
            method: "GET",
            pattern: "/v1/locations/:locationId",
            scopes: GOOGLE_SCOPES.business,
        },
        getLocation,
    ),
]
