import { SEED_NAMES } from "@modules/platform/simulation-vendor"

/** The prefix of every Google API scope. */
const API = "https://www.googleapis.com/auth/"

const scopes = (...names: ReadonlyArray<string>): ReadonlyArray<string> => names.map((name) => `${API}${name}`)

/** The identity scopes an app may ask for by their short names. */
export const GOOGLE_IDENTITY_SCOPES: ReadonlyArray<string> = [
    "openid",
    "email",
    "profile",
    ...scopes("userinfo.email", "userinfo.profile"),
]

/** The scopes of one kind of call. */
type Allowed = ReadonlyArray<string>

/** The calls an app makes, each with the scopes that let it through. */
export interface GoogleScopeSet {
    /** The list of calendars. */
    readonly calendarListRead: Allowed
    /** Reading and watching events. */
    readonly eventsRead: Allowed
    /** Changing events. */
    readonly eventsWrite: Allowed
    /** Free/busy. */
    readonly freeBusy: Allowed
    /** Stopping a channel. */
    readonly channelStop: Allowed
    /** File metadata and the change list. */
    readonly driveRead: Allowed
    /** File bytes. */
    readonly driveContent: Allowed
    /** Changing files. */
    readonly driveWrite: Allowed
    /** Reading cells. */
    readonly sheetsRead: Allowed
    /** Writing cells. */
    readonly sheetsWrite: Allowed
    /** The accounts and locations of a business. */
    readonly business: Allowed
    /** The reviews of a location and the answers to them. */
    readonly reviews: Allowed
    /** Who the person is. */
    readonly identity: Allowed
}

/** Which scopes let a call through; any one of a list is enough. */
export const GOOGLE_SCOPES: GoogleScopeSet = {
    calendarListRead: scopes(
        "calendar",
        "calendar.readonly",
        "calendar.calendarlist",
        "calendar.calendarlist.readonly",
    ),
    eventsRead: scopes("calendar", "calendar.readonly", "calendar.events", "calendar.events.readonly"),
    eventsWrite: scopes("calendar", "calendar.events"),
    freeBusy: scopes("calendar", "calendar.readonly", "calendar.freebusy"),
    channelStop: scopes("calendar", "calendar.readonly", "calendar.events", "calendar.events.readonly"),
    driveRead: scopes("drive", "drive.readonly", "drive.file", "drive.metadata", "drive.metadata.readonly"),
    driveContent: scopes("drive", "drive.readonly", "drive.file"),
    driveWrite: scopes("drive", "drive.file"),
    sheetsRead: scopes("spreadsheets", "spreadsheets.readonly", "drive", "drive.readonly", "drive.file"),
    sheetsWrite: scopes("spreadsheets", "drive", "drive.file"),
    business: scopes("business.manage"),
    reviews: scopes("business.manage", "plus.business.manage"),
    identity: GOOGLE_IDENTITY_SCOPES,
}

/** The scope that reaches only the files the app itself made. */
export const GOOGLE_FILE_SCOPE: string = `${API}drive.file`

/** Every scope the simulator knows. */
export const GOOGLE_KNOWN_SCOPES: ReadonlyArray<string> = [
    ...new Set(Object.values<Allowed>({ ...GOOGLE_SCOPES }).flat()),
]

/** The real hosts of the Business Profile APIs; each counts its calls apart. */
export const GOOGLE_BUSINESS_HOSTS = {
    accounts: "mybusinessaccountmanagement.googleapis.com",
    locations: "mybusinessbusinessinformation.googleapis.com",
    reviews: "mybusiness.googleapis.com",
} as const

/** The id of the built-in shop. */
export const GOOGLE_SAMPLE_SHOP = "tiem-mau"

/** The location of the built-in shop. */
export const GOOGLE_LOCATION_ID = "10000000000000000001"

/** The time zone of every sample calendar. */
export const GOOGLE_TIME_ZONE = "Asia/Ho_Chi_Minh"

/** The mime type of a folder. */
export const GOOGLE_FOLDER_TYPE = "application/vnd.google-apps.folder"

/** The mime type of a spreadsheet. */
export const GOOGLE_SHEET_TYPE = "application/vnd.google-apps.spreadsheet"

/** The start of the mime type of every Docs editors file. */
export const GOOGLE_APPS_PREFIX = "application/vnd.google-apps."

/** A person who has a Google account in a fresh simulator. */
export interface GoogleSeedOwner {
    /** The id of the played person. */
    readonly id: string
    /** The address of the account, always at `example.test`. */
    readonly email: string
    /** The name the account shows. */
    readonly name: string
}

/** The three sample accounts: the first people of every fresh simulator. */
export const GOOGLE_SEED_OWNERS: readonly [GoogleSeedOwner, GoogleSeedOwner, GoogleSeedOwner] = [
    { id: "p-an", email: "an@example.test", name: SEED_NAMES["p-an"] },
    { id: "p-binh", email: "binh@example.test", name: SEED_NAMES["p-binh"] },
    { id: "p-chi", email: "chi@example.test", name: SEED_NAMES["p-chi"] },
]
