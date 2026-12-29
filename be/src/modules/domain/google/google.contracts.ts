/** Who made or last changed a thing: the app through the API, or the person at the screen. */
export type GoogleActor = "app" | "person"

/** One event. `start` and `end` are ISO instants, or plain dates (`2026-12-29`) for a whole day. */
export interface GoogleEvent {
    /** Given by the app on insert or a random hex text; unique in its calendar. */
    readonly id: string
    /** The title; empty when none was given. */
    summary: string
    /** The notes; empty when none were given. */
    description: string
    /** The place as free text; empty when none was given. */
    location: string
    /** When it begins: a UTC ISO instant, or `yyyy-mm-dd` for a whole day. */
    start: string
    /** When it ends, in the same two forms as `start`. */
    end: string
    /** The invited e-mail addresses. */
    attendees: Array<string>
    /** A deleted event stays here as `cancelled`. */
    status: "confirmed" | "tentative" | "cancelled"
    /** The simulated ISO instant it was first made. */
    readonly created: string
    /** The ISO instant of the last change; it rises within a calendar, which sync tokens rely on. */
    updated: string
    /** Who made that last change. */
    lastActor: GoogleActor
}

/** One calendar of one profile. The primary one has the profile's email as its id. */
export interface GoogleCalendar {
    /** The id in the API path: the owner's e-mail address for the primary calendar. */
    readonly id: string
    /** The simulator profile that owns it. */
    readonly profileId: string
    /** The name the calendar list shows. */
    readonly summary: string
    /** IANA zone name shown with each timed event. */
    readonly timeZone: string
    /** Whether `primary` in a path means this calendar. */
    readonly primary: boolean
    /** Every event, the cancelled ones too. */
    readonly events: Array<GoogleEvent>
}

/** One file or folder of Drive. `content` is base64, or null for a folder and a spreadsheet. */
export interface GoogleFile {
    /** Starts `1A` when the app made the file, which is what `drive.file` reaches, and `1P` otherwise. */
    readonly id: string
    /** The profile whose Drive holds it. */
    readonly profileId: string
    /** The file name as Drive shows it. */
    name: string
    /** Decides the kind: a folder and a spreadsheet have their Google types. */
    readonly mimeType: string
    /** The id of its folder; null at the root. */
    parentId: string | null
    /** The bytes in base64; null for a folder and a spreadsheet, whose cells are kept apart. */
    content: string | null
    /** The simulated ISO instant it was made. */
    readonly created: string
    /** The simulated ISO instant of the last change. */
    modified: string
    /** Whether it is in the bin. */
    trashed: boolean
    /** Who made that last change. */
    lastActor: GoogleActor
}

/** One tab of a spreadsheet. Row and column 0 are A1. `appRows` lists the rows the app wrote. */
export interface GoogleSheetTab {
    /** The tab name a range names. */
    readonly title: string
    /** Cell texts by row, then column; rows may differ in length. */
    rows: Array<Array<string>>
    /** Indexes (0 is row 1) of the rows the app has written to. */
    appRows: Array<number>
}

/** The cells of the spreadsheet file with the same id. */
export interface GoogleSpreadsheet {
    /** The id of its Drive file. */
    readonly id: string
    /** The tabs in order; a range without a tab name reads the first. */
    readonly tabs: Array<GoogleSheetTab>
}

/** A watch the app opened. */
export interface GoogleChannel {
    /** The channel id the app chose, sent as `X-Goog-Channel-ID`. */
    readonly id: string
    /** A hash of `resource`, which the app must send back to stop the channel. */
    readonly resourceId: string
    /** `calendar:<id>` or `changes:<profileId>`. */
    readonly resource: string
    /** The URL the notices are posted to. */
    readonly address: string
    /** The app's own text sent back with every notice; null when it gave none. */
    readonly token: string | null
    /** The simulated ISO instant after which no notice is sent. */
    readonly expiresAt: string
    /** The number of the last notice of this channel; 0 before the first. */
    messageNumber: number
}

/** One line of the Drive change list; its place in the array plus one is the page token after it. */
export interface GoogleChange {
    /** Whose change list this line belongs to. */
    readonly profileId: string
    /** The file that changed. */
    readonly fileId: string
    /** The simulated ISO instant of the change. */
    readonly at: string
    /** True when the file was deleted for good. */
    readonly removed: boolean
}

/** The sign-in page an app opened; the screen reads it by `?request=<id>`. */
export interface GoogleSignInRequest {
    /** A random hex text; a `nonce`, when the app sent one, follows a dot in base64url. */
    readonly id: string
    /** The OAuth client that opened the page. */
    readonly clientId: string
    /** Where the browser goes back to with the code or the refusal. */
    readonly redirectUri: string
    /** The app's `state`, returned on the redirect; null when it sent none. */
    readonly state: string | null
    /** The scopes the app asked for. */
    readonly scopes: ReadonlyArray<string>
    /** True for `access_type=offline`, which also gives a refresh token. */
    readonly offline: boolean
    /** The PKCE challenge, with a `plain:` prefix unless the method is S256; null without PKCE. */
    readonly codeChallenge: string | null
    /** The `login_hint` of the app, or null. */
    readonly loginHint: string | null
    /** The simulated ISO instant the page was opened. */
    readonly at: string
}

/** A one-time code, good for ten minutes. */
export interface GoogleCode {
    /** The text the app exchanges at `/token`; the `nonce` follows a dot. */
    readonly code: string
    /** The client the code was given to. */
    readonly clientId: string
    /** The exchange must name this same address. */
    readonly redirectUri: string
    /** Who signed in. */
    readonly profileId: string
    /** The scopes the person ticked. */
    readonly scopes: ReadonlyArray<string>
    /** Whether the exchange also gives a refresh token. */
    readonly offline: boolean
    /** The challenge the verifier must match; null without PKCE. */
    readonly codeChallenge: string | null
    /** The simulated ISO instant after which the exchange is refused. */
    readonly expiresAt: string
}

/** What a person allowed one app. */
export interface GoogleGrant {
    /** A random hex text the access tokens point at. */
    readonly id: string
    /** The client that was allowed. */
    readonly clientId: string
    /** The person who allowed it. */
    readonly profileId: string
    /** What the app may do with its tokens. */
    scopes: ReadonlyArray<string>
    /** The refresh token of the grant; null without offline access. */
    readonly renewalToken: string | null
    /** Set by `/revoke`; a revoked grant gives no new access token. */
    revoked: boolean
}

/** An access token, good for one hour. */
export interface GoogleToken {
    /** The bearer text of the `Authorization` header. */
    readonly token: string
    /** The grant that says who it acts for and with which scopes. */
    readonly grantId: string
    /** The simulated ISO instant it stops working. */
    readonly expiresAt: string
    /** False once it was revoked or broken by mode `expired`. */
    valid: boolean
}

/** What the business answered to a review. */
export interface GoogleReviewReply {
    /** The words of the owner, at most 4096 bytes. */
    readonly comment: string
    /** The simulated ISO instant of the last answer. */
    readonly updated: string
}

/** One review of a business location. */
export interface GoogleReview {
    /** The `reviewId` of the API; letters, digits, `_` and `-` only. */
    readonly id: string
    /** The simulator profile who wrote it; null for a customer nobody can play. */
    readonly profileId: string | null
    /** The name shown with it; empty when `isAnonymous`. */
    readonly displayName: string
    /** Whether the customer hides who they are. */
    readonly isAnonymous: boolean
    /** 1 to 5. */
    stars: number
    /** The customer's words; empty for a review of stars only. */
    comment: string
    /** The simulated ISO instant it was first left. */
    readonly created: string
    /** The ISO instant the customer last changed it; no two reviews of a location share one, and an answer does not move it. */
    updated: string
    /** The answer of the business, or null. */
    reply: GoogleReviewReply | null
}

/** One place of business on Google Maps. */
export interface GoogleLocation {
    /** Digits only; the API names it `locations/<id>`. */
    readonly id: string
    /** The profile whose Business Profile account holds it; null when everybody who signs in at the shop's app does. */
    readonly profileId: string | null
    /** The name of the business. */
    readonly title: string
    /** Its phone number, `+84` first. */
    readonly phone: string
    /** Street and number. */
    readonly street: string
    /** The city or province. */
    readonly city: string
    /** At most one review of each profile, in the order they were first left. */
    reviews: Array<GoogleReview>
}

/** A location as the account that asks for it holds it. */
export interface GoogleHeldLocation extends GoogleLocation {
    /** The profile whose account it is named after. */
    readonly profileId: string
}

/** The calls one Business Profile API with a published quota answered in the running minute. */
export interface GoogleQuota {
    /** The real host of the API; each has a quota of its own. */
    readonly service: string
    /** The simulated minute the calls are counted in, since 1970. */
    readonly minute: number
    /** How many calls it let through. */
    calls: number
}

/** Everything the Google simulator holds. */
export interface GoogleState {
    /** The calendars of every profile. */
    readonly calendars: Array<GoogleCalendar>
    /** The Drive files and folders of every profile. */
    readonly files: Array<GoogleFile>
    /** The cells of each spreadsheet file. */
    readonly spreadsheets: Array<GoogleSpreadsheet>
    /** The business locations of every profile, with their reviews. */
    readonly locations: Array<GoogleLocation>
    /** The running minute of each Business Profile API that was called. */
    quotas: Array<GoogleQuota>
    /** The Drive change lines, the oldest first. */
    readonly changes: Array<GoogleChange>
    /** The open watches; expired ones are dropped at the next notice or watch. */
    channels: Array<GoogleChannel>
    /** Sign-in pages that were opened and not yet answered. */
    signInRequests: Array<GoogleSignInRequest>
    /** Codes given out and not yet exchanged. */
    codes: Array<GoogleCode>
    /** What people allowed, the revoked grants too. */
    grants: Array<GoogleGrant>
    /** Access tokens that were issued. */
    tokens: Array<GoogleToken>
}

/** The setting keys. */
export type GoogleSettingKey = "clientId" | "clientSecret"

/** `POST /_sim/google/sign-in`: the answer on the sign-in page. Answers `{ redirectTo }`. */
export interface GoogleSignInInput {
    /** The `request` of the sign-in page that is answered. */
    readonly requestId: string
    /** False sends the app `error=access_denied`. */
    readonly allow: boolean
    /** Who signs in; required when `allow` is true. */
    readonly profileId?: string
    /** The scopes ticked; all that were asked for when absent. */
    readonly scopes?: ReadonlyArray<string>
}

/** `POST /_sim/google/events` creates (no `eventId`) or changes an event as the person; `/_sim/google/events-delete` removes it. */
export interface GoogleEventInput {
    /** The id of the calendar to write to. */
    readonly calendarId: string
    /** The event to change; absent creates one. */
    readonly eventId?: string
    /** The new title; absent keeps the old one. */
    readonly summary?: string
    /** A date or an ISO instant with offset; required for a new event. */
    readonly start?: string
    /** In the same form as `start`, and not before it. */
    readonly end?: string
}

/** `POST /_sim/google/cells`: the person types into one cell. */
export interface GoogleCellInput {
    /** The id of the spreadsheet file. */
    readonly spreadsheetId: string
    /** The title of the tab. */
    readonly tab: string
    /** Row of the cell; 0 is row 1. */
    readonly row: number
    /** Column of the cell; 0 is A. */
    readonly column: number
    /** The text the cell then holds. */
    readonly value: string
}

/** `POST /_sim/google/files` adds a text file as the person; `/_sim/google/files-delete` takes `{ fileId }`. */
export interface GoogleFileInput {
    /** Whose Drive gets the file. */
    readonly profileId: string
    /** The file name. */
    readonly name: string
    /** What the `text/plain` file holds. */
    readonly text: string
}
