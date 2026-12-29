import { createHmac } from "node:crypto"
import type {
    SimulationContext,
    SimulationDeliveryId,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"
import type { TiktokState } from "./tiktok.contracts"

const MINUTE_MS = 60_000
// guess: TikTok says "over 72 hours with backoff" and publishes no steps
const RETRY_MINUTES = [1, 5, 30, 120, 360, 720, 1440, 1440]
// guess: the timeout is not published
const TIMEOUT_MS = 10_000

/** Queues one TikTok event of a person; `content` travels as a JSON text inside the JSON. */
export const tiktokEvent = (
    context: SimulationContext<TiktokState>,
    event: "authorization.removed" | "video.upload.failed" | "video.publish.completed",
    profileId: string,
    content: object,
): SimulationDeliveryId =>
    context.emit({
        type: event,
        payload: {
            client_key: context.settings.values.clientKey ?? "",
            event,
            create_time: Math.floor(context.now().getTime() / 1000),
            user_openid: context.state.accounts.find((account) => account.profileId === profileId)?.openId ?? "",
            content: JSON.stringify(content),
        },
    })

/** How TikTok sends, signs and judges its webhooks. */
export const TIKTOK_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: RETRY_MINUTES.map((minutes) => minutes * MINUTE_MS),
    scheduleIsPublished: false,
    retriesUnreachable: true,
    serialize: (payload) => Buffer.from(JSON.stringify(payload)),
    sign: ({ body, settings, timestampSeconds }) => {
        const signature = createHmac("sha256", settings.values.clientSecret ?? "")
            .update(`${timestampSeconds}.`)
            .update(body)
            .digest("hex")
        return {
            headers: { "tiktok-signature": `t=${timestampSeconds},s=${signature}` },
            signedText: `${timestampSeconds}.${body.toString("utf8")}`,
        }
    },
    judge: ({ status }) => (status === 200 ? { ok: true } : { ok: false, failure: "status", retry: true }),
}
