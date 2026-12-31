import { META_COPY } from "./messages/meta.messages"
import {
    SAMPLE_SHOP_COPY,
    type SimulationContext,
    type SimulationRequest,
    type SimulationResponse,
    type SimulationRoute,
    type SimulationVendor,
} from "@modules/platform/simulation-vendor"
import { isDomainError } from "@modules/platform/errors"
import { META_ACTIONS } from "./actions.policy"
import { batchOperations, runBatch, type BatchAnswer } from "./batch.policy"
import { graphErrorResponse, graphServerError, missingObject, rateRefusal, graphError } from "./errors.policy"
import { MetaError, MetaErrorCode } from "./errors/meta.error"
import type { GraphMethod, GraphParams } from "./graph.contracts"
import { mediaFile } from "./media.policy"
import type { MetaState } from "./meta.contracts"
import { paramsOf, presentedToken, segmentsOf } from "./request.policy"
import { routeGraph } from "./router.policy"
import { metaSeed } from "./seed.policy"
import { metaKeep, metaOwns, metaTell } from "./shop.policy"
import { metaDress, pageIdOfShop } from "./shop-page.policy"
import { SEED_PAGE } from "./seed.templates"
import { openSignIn } from "./signin.policy"
import { debugToken, exchangeToken, invalidateTokens, resolveToken } from "./tokens.policy"
import { META_WEBHOOK } from "./webhook.policy"

/** One Graph call with the token it presented, before the token is checked. */
interface Incoming {
    readonly method: GraphMethod
    readonly segments: ReadonlyArray<string>
    readonly params: GraphParams
    readonly presented: string | null
    readonly context: SimulationContext<MetaState>
}

/** Counts the call against the hourly limits. */
const count = (context: SimulationContext<MetaState>, pageId: string | null): void => {
    const hour = Math.floor(context.now().getTime() / 3_600_000)
    const appCalls = context.nextNumber(`app:${hour}`, 0)
    const pageCalls = pageId === null ? 0 : context.nextNumber(`page:${pageId}:${hour}`, 0)
    const refusal = rateRefusal({ appCalls, pageCalls, pageMessages: 0 })
    if (refusal) throw refusal
}

const answer = (incoming: Incoming): object | Promise<object> => {
    const { method, segments, params, presented, context } = incoming
    if (segments.join("/") === "debug_token" && method === "GET") return debugToken(context, params, presented)
    if (segments.join("/") === "oauth/access_token") return exchangeToken(context, params)
    const token = resolveToken(context, presented)
    count(context, token.kind === "page" ? (token.pageIds[0] ?? null) : null)
    return routeGraph({ method, segments, params, token, context })
}

/** Runs a call; a refusal of ours becomes its wire answer, anything else goes on to the engine's 500. */
const guarded = async (
    context: SimulationContext<MetaState>,
    run: () => SimulationResponse | Promise<SimulationResponse>,
): Promise<SimulationResponse> => {
    try {
        return await run()
    } catch (error) {
        if (isDomainError(error) && error instanceof MetaError) return graphErrorResponse(error, context.randomHex(11))
        throw error
    }
}

const attempt = (incoming: Incoming): Promise<SimulationResponse> =>
    guarded(incoming.context, async () => ({ status: 200, json: await answer(incoming) }))

const batch = (incoming: Incoming): Promise<object> => {
    const operations = batchOperations(incoming.params)
    return runBatch({
        operations,
        run: async (operation, segments, params): Promise<BatchAnswer> => {
            const own = typeof params.access_token === "string" ? params.access_token : null
            const response = await attempt({
                method: operation.method,
                segments,
                params,
                presented: operation.token ?? own ?? incoming.presented,
                context: incoming.context,
            })
            return { status: response.status, body: response.json }
        },
    })
}

const graph =
    (method: GraphMethod) =>
    (request: SimulationRequest, context: SimulationContext<MetaState>): Promise<SimulationResponse> =>
        guarded(context, () => {
            const params = paramsOf(request)
            const segments = segmentsOf(request.path)
            const presented = presentedToken(request, params)
            const incoming: Incoming = { method, segments, params, presented, context }
            if (method === "POST" && segments.length === 0 && params.batch !== undefined)
                return batch(incoming).then((items) => ({ status: 200, json: items }))
            return attempt(incoming)
        })

/** The token exchange answers without a token, in every mode but those that fail the call. */
const open = (pattern: string, handle: SimulationRoute<MetaState>["handle"]): SimulationRoute<MetaState> => ({
    method: "GET",
    pattern,
    access: "open",
    handle,
})

const ROUTES: ReadonlyArray<SimulationRoute<MetaState>> = [
    open("/_media/:file", mediaFile),
    open("/dialog/oauth", openSignIn),
    open("/:version/dialog/oauth", openSignIn),
    open("/oauth/access_token", graph("GET")),
    open("/:version/oauth/access_token", graph("GET")),
    ...(["GET", "POST", "DELETE"] as const).map((method): SimulationRoute<MetaState> => ({
        method,
        pattern: "/*path",
        access: "token",
        handle: graph(method),
    })),
]

const HANDLE: RegExp = /^[A-Za-z0-9][A-Za-z0-9._]{1,29}$/
const HANDLE_REFUSAL = "The name in links must have 2 to 30 letters, digits, dots or underscores."

const PAGE_ID: RegExp = /^\d{5,32}$/
const PAGE_ID_REFUSAL = "The Page id must have 5 to 32 digits."

/** Facebook, Messenger and Instagram: the Graph API, its webhooks and what a person does at its screens. */
export const META_VENDOR: SimulationVendor<MetaState> = {
    id: "meta",
    title: META_COPY.title,
    portOffset: 1,
    realHosts: ["graph.facebook.com", "www.facebook.com", "facebook.com", "graph.instagram.com"],
    settings: [
        {
            key: "appId",
            kind: "text",
            identity: true,
            initial: "900000000000001",
            initialElsewhere: { prefix: "9", digits: 14 },
        },
        { key: "appSecret", kind: "secret", initial: { prefix: "", hex: 32 } },
        { key: "verifyToken", kind: "secret", initial: { prefix: "verify_", hex: 16 } },
        { key: "pageToken", kind: "secret", identity: true, initial: { prefix: "EAAsimready", hex: 40 } },
        { key: "instagramCommentId", kind: "choice", choices: ["id", "comment_id"], initial: "id" },
    ],
    webhook: META_WEBHOOK,
    // one account stands for the Page and its Instagram; `handle` is the Instagram name, `pageId` the Page id
    account: {
        shows: ["logo", "cover", "kind", "description", "greeting", "phone", "address", "followers", "verified"],
        fields: [
            {
                key: "handle",
                pattern: HANDLE,
                refusal: HANDLE_REFUSAL,
                initial: "tiem.mau",
                initialElsewhere: (shopId) => shopId.replaceAll("-", "."),
            },
            {
                key: "pageId",
                pattern: PAGE_ID,
                refusal: PAGE_ID_REFUSAL,
                identity: true,
                initial: SEED_PAGE.id,
                initialElsewhere: pageIdOfShop,
            },
        ],
        sample: { kind: SAMPLE_SHOP_COPY.kind, greeting: SAMPLE_SHOP_COPY.greeting, followers: 128 },
    },
    routes: ROUTES,
    actions: META_ACTIONS,
    seed: metaSeed,
    owns: metaOwns,
    dress: metaDress,
    keep: metaKeep,
    tell: metaTell,
    chatPlaces: ["facebook", "instagram"],
    postPlaces: ["facebook", "instagram"],
    serverError: graphServerError,
    expiredToken: () => graphErrorResponse(graphError(MetaErrorCode.TokenExpired), "simulated190"),
    notFound: (request) => graphErrorResponse(missingObject(request.path), "simulated404"),
    expireTokens: invalidateTokens,
}
