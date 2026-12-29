import type { SimulationResponse, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { TiktokPrivacy, TiktokPublish, TiktokState } from "./tiktok.contracts"
import { userView } from "./tiktok-account.policy"
import { tiktokData, tiktokRefusal } from "./tiktok-answer.policy"
import { jsonBody } from "./tiktok-body.policy"
import { finishLater } from "./tiktok-finish.policy"
import { tiktokRoute, type TiktokCall } from "./tiktok-grant.policy"
import { chunksFit } from "./tiktok-upload.policy"
import { tiktokDirectSchema, tiktokInboxSchema, tiktokStatusSchema, type TiktokSourceInfo } from "./tiktok.schema"
import { TIKTOK_PRIVACY_OPTIONS } from "./tiktok.templates"

const PUBLISH_ID_HEX = 24
const KEPT_PUBLISHES = 100

const badParam = (logId: string, message: string): SimulationResponse =>
    tiktokRefusal(400, "invalid_param", message, logId)

const creatorInfo = ({ context, grant, logId }: TiktokCall): SimulationResponse => {
    const account = context.state.accounts.find((candidate) => candidate.profileId === grant.profileId)
    if (!account) return badParam(logId, "The user has no account")
    const user = userView(context, account)
    return tiktokData(
        {
            creator_avatar_url: user.avatar_url,
            creator_username: account.username,
            creator_nickname: user.display_name,
            privacy_level_options: TIKTOK_PRIVACY_OPTIONS,
            comment_disabled: false,
            duet_disabled: false,
            stitch_disabled: false,
            max_video_post_duration_sec: 600,
        },
        logId,
    )
}

/** What a new publish differs in from one kind of call to the other. */
interface Draft {
    readonly kind: TiktokPublish["kind"]
    readonly title: string
    readonly privacy: TiktokPrivacy
    readonly source: TiktokSourceInfo
}

/** Records the publish and answers its id, with an upload address for a file. A pulled address is never fetched. */
const start = ({ context, grant, logId }: TiktokCall, { kind, title, privacy, source }: Draft): SimulationResponse => {
    const file = source.source === "FILE_UPLOAD" ? source : null
    if (file && !chunksFit(file.video_size, file.chunk_size, file.total_chunk_count))
        return badParam(logId, "video_size, chunk_size and total_chunk_count do not fit the chunk rules")
    const prefix = `v_${kind === "inbox" ? "inbox" : "pub"}_${file ? "file" : "url"}~v2.`
    const id = `${prefix}${context.randomHex(PUBLISH_ID_HEX)}`
    const publish: TiktokPublish = {
        id,
        profileId: grant.profileId,
        kind,
        source: source.source,
        title,
        privacy,
        at: context.now().toISOString(),
        videoBytes: file?.video_size ?? 0,
        uploadedBytes: 0,
        status: file ? "PROCESSING_UPLOAD" : "PROCESSING_DOWNLOAD",
        failReason: null,
        videoId: null,
        deliveryId: null,
    }
    context.state.publishes.unshift(publish)
    context.state.publishes.splice(KEPT_PUBLISHES)
    if (!file) {
        finishLater(context, id)
        return tiktokData({ publish_id: id }, logId)
    }
    return tiktokData({ publish_id: id, upload_url: `${context.origin}/upload/video/${id}` }, logId)
}

const directInit = (call: TiktokCall): SimulationResponse => {
    const { request, context, logId } = call
    const body = jsonBody(request, tiktokDirectSchema)
    if (!body) return badParam(logId, "post_info or source_info is missing or wrong")
    const privacy = TIKTOK_PRIVACY_OPTIONS.find((option) => option === body.post_info.privacy_level)
    if (!privacy)
        return tiktokRefusal(403, "privacy_level_option_mismatch", "privacy_level is not one of the options", logId)
    if (context.settings.values.audited !== "true" && privacy !== "SELF_ONLY")
        return tiktokRefusal(
            403,
            "unaudited_client_can_only_post_to_private_accounts",
            "An unaudited app can only post with SELF_ONLY",
            logId,
        )
    return start(call, { kind: "direct", title: body.post_info.title ?? "", privacy, source: body.source_info })
}

const inboxInit = (call: TiktokCall): SimulationResponse => {
    const body = jsonBody(call.request, tiktokInboxSchema)
    if (!body) return badParam(call.logId, "source_info is missing or wrong")
    // the person chooses the caption and the audience in the app; until then the draft is private
    return start(call, { kind: "inbox", title: "", privacy: "SELF_ONLY", source: body.source_info })
}

const statusFetch = ({ request, context, grant, logId }: TiktokCall): SimulationResponse => {
    const body = jsonBody(request, tiktokStatusSchema)
    const publish = context.state.publishes.find((candidate) => candidate.id === body?.publish_id)
    if (!publish) return tiktokRefusal(400, "invalid_publish_id", "The publish_id does not exist", logId)
    if (publish.profileId !== grant.profileId)
        return tiktokRefusal(
            400,
            "token_not_authorized_for_specified_publish_id",
            "The token belongs to another user",
            logId,
        )
    const isPublic = publish.videoId !== null && publish.privacy === "PUBLIC_TO_EVERYONE"
    const counted = publish.source === "FILE_UPLOAD" ? "uploaded_bytes" : "downloaded_bytes"
    return tiktokData(
        {
            status: publish.status,
            ...(publish.failReason === null ? {} : { fail_reason: publish.failReason }),
            // the field name is spelled this way by TikTok
            publicaly_available_post_id: isPublic ? [Number(publish.videoId)] : [],
            [counted]: publish.uploadedBytes,
        },
        logId,
    )
}

const WRITE = ["video.publish"]

/** The content posting API. */
export const TIKTOK_PUBLISH_ROUTES: ReadonlyArray<SimulationRoute<TiktokState>> = [
    tiktokRoute({
        method: "POST",
        pattern: "/v2/post/publish/creator_info/query",
        scopes: WRITE,
        handle: creatorInfo,
    }),
    tiktokRoute({ method: "POST", pattern: "/v2/post/publish/video/init", scopes: WRITE, handle: directInit }),
    tiktokRoute({
        method: "POST",
        pattern: "/v2/post/publish/inbox/video/init",
        scopes: ["video.upload"],
        handle: inboxInit,
    }),
    tiktokRoute({
        method: "POST",
        pattern: "/v2/post/publish/status/fetch",
        scopes: ["video.publish", "video.upload"],
        handle: statusFetch,
    }),
]
