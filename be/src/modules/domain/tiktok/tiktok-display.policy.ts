import type { SimulationResponse, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { TiktokState, TiktokVideo } from "./tiktok.contracts"
import { publicVideos, userView, videoView } from "./tiktok-account.policy"
import { tiktokData, tiktokRefusal } from "./tiktok-answer.policy"
import { jsonBody } from "./tiktok-body.policy"
import { tiktokRoute, type TiktokCall } from "./tiktok-grant.policy"
import { tiktokListSchema, tiktokQuerySchema } from "./tiktok.schema"
import { TIKTOK_USER_FIELDS, TIKTOK_VIDEO_FIELDS } from "./tiktok.templates"

const DEFAULT_PAGE = 10

/** The `fields` query as names, or null when it is empty or names an unknown field. */
const fieldsOf = (query: URLSearchParams, known: ReadonlyArray<string>): ReadonlyArray<string> | null => {
    const fields = (query.get("fields") ?? "").split(",").filter((field) => field !== "")
    return fields.length > 0 && fields.every((field) => known.includes(field)) ? fields : null
}

const picked = (view: Readonly<Record<string, unknown>>, fields: ReadonlyArray<string>): object =>
    Object.fromEntries(fields.map((field) => [field, view[field]]))

const badParams = (logId: string, message: string): SimulationResponse =>
    tiktokRefusal(400, "invalid_params", message, logId)

const userInfo = ({ request, context, grant, logId }: TiktokCall): SimulationResponse => {
    const fields = fieldsOf(request.query, Object.keys(TIKTOK_USER_FIELDS))
    if (!fields) return badParams(logId, "fields is required and must name known fields")
    if (!fields.every((field) => grant.scopes.includes(TIKTOK_USER_FIELDS[field] ?? "")))
        return tiktokRefusal(401, "scope_not_authorized", "Some fields need a scope the user did not allow", logId)
    const account = context.state.accounts.find((candidate) => candidate.profileId === grant.profileId)
    return account
        ? tiktokData({ user: picked(userView(context, account), fields) }, logId)
        : badParams(logId, "The user has no account")
}

const videoRows = (
    { context }: TiktokCall,
    videos: ReadonlyArray<TiktokVideo>,
    fields: ReadonlyArray<string>,
): ReadonlyArray<object> => videos.map((video) => picked(videoView(context, video), fields))

const videoList = (call: TiktokCall): SimulationResponse => {
    const { request, context, grant, logId } = call
    const fields = fieldsOf(request.query, TIKTOK_VIDEO_FIELDS)
    const body = jsonBody(request, tiktokListSchema)
    if (!fields || !body) return badParams(logId, "fields, cursor or max_count is wrong")
    const before = body.cursor ?? Number.MAX_SAFE_INTEGER
    const rest = publicVideos(context.state, grant.profileId).filter((video) => Date.parse(video.at) < before)
    const page = rest.slice(0, body.max_count ?? DEFAULT_PAGE)
    const last = page.at(-1)
    return tiktokData(
        {
            videos: videoRows(call, page, fields),
            cursor: last ? Date.parse(last.at) : before,
            has_more: rest.length > page.length,
        },
        logId,
    )
}

const videoQuery = (call: TiktokCall): SimulationResponse => {
    const { request, context, grant, logId } = call
    const fields = fieldsOf(request.query, TIKTOK_VIDEO_FIELDS)
    const body = jsonBody(request, tiktokQuerySchema)
    if (!fields || !body) return badParams(logId, "fields or filters.video_ids is wrong")
    // guess: like the list, the query shows public videos only
    const found = publicVideos(context.state, grant.profileId).filter((video) =>
        body.filters.video_ids.includes(video.id),
    )
    return tiktokData({ videos: videoRows(call, found, fields) }, logId)
}

/** The display API: the person's own profile and public videos. */
export const TIKTOK_DISPLAY_ROUTES: ReadonlyArray<SimulationRoute<TiktokState>> = [
    tiktokRoute({
        method: "GET",
        pattern: "/v2/user/info",
        scopes: ["user.info.basic", "user.info.profile", "user.info.stats"],
        handle: userInfo,
    }),
    tiktokRoute({ method: "POST", pattern: "/v2/video/list", scopes: ["video.list"], handle: videoList }),
    tiktokRoute({ method: "POST", pattern: "/v2/video/query", scopes: ["video.list"], handle: videoQuery }),
]
