/** What differs between the four permission pages; the card itself is one mould. */
interface ConsentVendor {
    /** The vendor's own name of the client id parameter. */
    readonly clientParameter: string
    /** The path an app sends the person to, to open a permission page. */
    readonly authorizePath: string
    /** The parameters to check when that happens. */
    readonly checked: ReadonlyArray<string>
}

/** The four vendors that show a permission page. */
export const CONSENT_VENDORS: Readonly<Record<"google" | "meta" | "tiktok" | "zalo", ConsentVendor>> = {
    google: {
        clientParameter: "client_id",
        authorizePath: "/o/oauth2/v2/auth",
        checked: ["client_id", "redirect_uri", "response_type", "scope"],
    },
    meta: {
        clientParameter: "client_id",
        authorizePath: "/dialog/oauth",
        checked: ["client_id", "redirect_uri"],
    },
    tiktok: {
        clientParameter: "client_key",
        authorizePath: "/v2/auth/authorize",
        checked: ["client_key", "redirect_uri", "response_type", "scope"],
    },
    zalo: {
        clientParameter: "app_id",
        authorizePath: "/v4/oa/permission",
        checked: ["app_id", "redirect_uri"],
    },
}

/** The permissions Facebook Login gives when the app names none (the simulator's `ALL_SCOPES`). */
export const META_DEFAULT_SCOPES: ReadonlyArray<string> = [
    "pages_show_list",
    "pages_messaging",
    "pages_read_engagement",
    "pages_read_user_content",
    "pages_manage_posts",
    "pages_manage_engagement",
    "pages_manage_metadata",
    "instagram_basic",
    "instagram_manage_messages",
    "instagram_manage_comments",
    "instagram_content_publish",
    "leads_retrieval",
]

/** The start of the Google scopes that are written as addresses; the rest of one is shown. */
const GOOGLE_SCOPE_HOST = "https://www.googleapis.com/"

/** The scope as the page prints it under its sentence: the vendor's own name, without Google's host. */
export const scopeName = (scope: string): string => scope.replace(GOOGLE_SCOPE_HOST, "")

/** The key of the sentence that says what one scope lets the app do; a scope outside this table has none. */
const SCOPE_KEYS: Readonly<Record<string, string>> = {
    openid: "openid",
    email: "email",
    profile: "profile",
    "auth/userinfo.email": "email",
    "auth/userinfo.profile": "profile",
    "auth/calendar": "calendar",
    "auth/calendar.readonly": "calendarRead",
    "auth/calendar.events": "calendarEvents",
    "auth/calendar.events.readonly": "calendarEventsRead",
    "auth/calendar.calendarlist": "calendarList",
    "auth/calendar.calendarlist.readonly": "calendarListRead",
    "auth/calendar.freebusy": "calendarBusy",
    "auth/drive": "drive",
    "auth/drive.readonly": "driveRead",
    "auth/drive.file": "driveFile",
    "auth/drive.metadata": "driveMetadata",
    "auth/drive.metadata.readonly": "driveMetadataRead",
    "auth/spreadsheets": "sheets",
    "auth/spreadsheets.readonly": "sheetsRead",
    "auth/business.manage": "business",
    "auth/plus.business.manage": "business",
    pages_show_list: "pagesList",
    pages_messaging: "pagesMessaging",
    pages_read_engagement: "pagesEngagement",
    pages_read_user_content: "pagesUserContent",
    pages_manage_posts: "pagesPosts",
    pages_manage_engagement: "pagesReplies",
    pages_manage_metadata: "pagesSettings",
    instagram_basic: "instagramBasic",
    instagram_manage_messages: "instagramMessages",
    instagram_manage_comments: "instagramComments",
    instagram_content_publish: "instagramPublish",
    leads_retrieval: "leads",
    "user.info.basic": "userBasic",
    "user.info.profile": "userProfile",
    "user.info.stats": "userStats",
    "video.list": "videoList",
    "video.publish": "videoPublish",
    "video.upload": "videoUpload",
}

/** The message key of a scope, or nothing for a scope the page has no sentence for. */
export const scopeKey = (scope: string): string | undefined => SCOPE_KEYS[scopeName(scope)]
