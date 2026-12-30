import { SAMPLE_SHOP_COPY, type SimulationVendor } from "@modules/platform/simulation-vendor"
import { appCredentialSettings } from "@modules/platform/simulation"
import type { TiktokState } from "./tiktok.contracts"
import { TIKTOK_ACTIONS } from "./tiktok-action.policy"
import { tiktokExpired, tiktokNotFound, tiktokServerError } from "./tiktok-answer.policy"
import { tiktokDress } from "./tiktok-account.policy"
import { TIKTOK_AUTHORIZE_ROUTE } from "./tiktok-authorize.policy"
import { TIKTOK_DISPLAY_ROUTES } from "./tiktok-display.policy"
import { TIKTOK_PUBLISH_ROUTES } from "./tiktok-publish.policy"
import { tiktokSeed } from "./tiktok-seed.policy"
import { tiktokKeep, tiktokOwns } from "./tiktok-shop.policy"
import { TIKTOK_TOKEN_ROUTES } from "./tiktok-token.policy"
import { TIKTOK_UPLOAD_ROUTE } from "./tiktok-upload.policy"
import { TIKTOK_WEBHOOK } from "./tiktok-webhook.policy"

const HANDLE: RegExp = /^[A-Za-z0-9][A-Za-z0-9._]{1,29}$/
const HANDLE_REFUSAL = "The name in links must have 2 to 30 letters, digits, dots or underscores."

/** TikTok: sign-in, the display API, content posting and webhooks. */
export const TIKTOK_VENDOR: SimulationVendor<TiktokState> = {
    id: "tiktok",
    title: "TikTok",
    portOffset: 3,
    realHosts: ["open.tiktokapis.com", "www.tiktok.com", "open-upload.tiktokapis.com"],
    settings: [
        ...appCredentialSettings({ key: "clientKey", prefix: "sim_ck_" }, { key: "clientSecret", prefix: "sim_cs_" }),
        { key: "audited", kind: "toggle", initial: "false" },
        { key: "autoFinish", kind: "toggle", initial: "true" },
    ],
    webhook: TIKTOK_WEBHOOK,
    account: {
        shows: ["logo", "description", "followers", "verified"],
        fields: [
            {
                key: "handle",
                pattern: HANDLE,
                refusal: HANDLE_REFUSAL,
                initial: "tiemmau",
                initialElsewhere: (shopId) => shopId.replaceAll("-", ""),
            },
        ],
        sample: { description: SAMPLE_SHOP_COPY.bio, followers: 1280 },
    },
    routes: [
        TIKTOK_AUTHORIZE_ROUTE,
        ...TIKTOK_TOKEN_ROUTES,
        ...TIKTOK_DISPLAY_ROUTES,
        ...TIKTOK_PUBLISH_ROUTES,
        TIKTOK_UPLOAD_ROUTE,
    ],
    actions: TIKTOK_ACTIONS,
    seed: tiktokSeed,
    owns: tiktokOwns,
    dress: tiktokDress,
    keep: tiktokKeep,
    serverError: tiktokServerError,
    expiredToken: tiktokExpired,
    notFound: tiktokNotFound,
    expireTokens: (state) => {
        for (const grant of state.grants) grant.accessValid = false
        return true
    },
}
