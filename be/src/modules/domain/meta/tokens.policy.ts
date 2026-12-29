import { timingSafeEqual } from "node:crypto"
import { META_COPY } from "./messages/meta.messages"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { badParameter, graphError } from "./errors.policy"
import { MetaErrorCode } from "./errors/meta.error"
import type { GraphCall, GraphParams } from "./graph.contracts"
import type { MetaCode, MetaPage, MetaState, MetaToken } from "./meta.contracts"
import { requiredText, textOf } from "./request.policy"

/**
 * The state entry that stands for the `pageToken` setting: the seed cannot know the setting, and expiry must still
 * reach it. A reset brings it back to life.
 */
export const READY_STATE_ENTRY = "seed-page-entry"

/** Every permission the simulator checks; the ready token holds all. */
export const ALL_SCOPES: ReadonlyArray<string> = [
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

const SHORT_SECONDS = 3600
const LONG_SECONDS = 5_184_000
const CODE_MS = 600_000

/** Equality of a given secret and the held one, in a time that does not tell where they differ. */
export const same = (given: string, held: string): boolean =>
    given.length === held.length && timingSafeEqual(Buffer.from(given, "utf16le"), Buffer.from(held, "utf16le"))

const expired = (token: MetaToken, now: Date): boolean =>
    !token.valid || (token.expiresAt !== null && Date.parse(token.expiresAt) <= now.getTime())

/** The token entry of what a call presented, live or refused with 190. */
export const resolveToken = (context: SimulationContext<MetaState>, presented: string | null): MetaToken => {
    if (!presented) throw graphError(MetaErrorCode.TokenInvalid, "An active access token must be used.")
    const ready = same(presented, context.settings.values.pageToken ?? "")
    const wanted = ready ? READY_STATE_ENTRY : presented
    const found = context.state.tokens.find((token) => same(token.token, wanted))
    if (!found || (!ready && presented === READY_STATE_ENTRY)) throw graphError(MetaErrorCode.TokenInvalid)
    if (expired(found, context.now())) throw graphError(MetaErrorCode.TokenExpired)
    return found
}

/** Refuses a token that is not the token of this Page or lacks the permission. */
export const requirePage = (call: GraphCall, page: MetaPage, scope: string): void => {
    const { token } = call
    if (token.kind !== "page" || !token.pageIds.includes(page.id))
        throw graphError(MetaErrorCode.Permission, "A page access token of this Page is required.")
    if (!token.scopes.includes(scope)) throw graphError(MetaErrorCode.Permission, `Requires ${scope}.`)
}

/** What a new token is made of. */
export interface TokenParams {
    /** Person token or Page token. */
    readonly kind: MetaToken["kind"]
    /** Person the token acts for, or null. */
    readonly profileId: string | null
    /** Pages the token may act on. */
    readonly pageIds: ReadonlyArray<string>
    /** Permissions the token carries. */
    readonly scopes: ReadonlyArray<string>
    /** Null never expires. */
    readonly seconds: number | null
}

/** Adds a new token to the state. */
export const issueToken = (context: SimulationContext<MetaState>, params: TokenParams): MetaToken => {
    const { seconds, ...rest } = params
    const token: MetaToken = {
        ...rest,
        token: `EAAsim${context.randomHex(40)}`,
        expiresAt: seconds === null ? null : new Date(context.now().getTime() + seconds * 1000).toISOString(),
        valid: true,
    }
    context.state.tokens = [...context.state.tokens, token].slice(-500)
    return token
}

/** Invalidates every user and page token; the app gets new ones by signing in again. */
export const invalidateTokens = (state: MetaState): boolean => {
    for (const token of state.tokens) token.valid = false
    return true
}

/** The page token of one Page for a user token; a token from a long-lived user token never expires. */
export const pageTokenFor = (call: GraphCall, pageId: string): string => {
    const { context, token: user } = call
    const long = user.expiresAt === null || Date.parse(user.expiresAt) - context.now().getTime() > SHORT_SECONDS * 1000
    return issueToken(context, {
        kind: "page",
        profileId: user.profileId,
        pageIds: [pageId],
        scopes: user.scopes,
        seconds: long ? null : SHORT_SECONDS,
    }).token
}

const checkApp = (context: SimulationContext<MetaState>, params: GraphParams): void => {
    const { appId = "", appSecret = "" } = context.settings.values
    if (!same(textOf(params, "client_id") ?? "", appId))
        throw badParameter("Error validating application: client_id is not this app.")
    if (!same(textOf(params, "client_secret") ?? "", appSecret)) throw badParameter("Error validating client secret.")
}

const takeCode = (context: SimulationContext<MetaState>, params: GraphParams): MetaCode => {
    const value = requiredText(params, "code")
    const found = context.state.codes.find((code) => code.code === value)
    if (!found) throw badParameter("This authorization code has been used or is unknown.")
    if (Date.parse(found.expiresAt) <= context.now().getTime())
        throw badParameter("This authorization code has expired.")
    if (textOf(params, "redirect_uri") !== found.redirectUri)
        throw badParameter("redirect_uri does not match the one of the sign-in.")
    context.state.codes = context.state.codes.filter((code) => code !== found)
    return found
}

/** `GET /oauth/access_token`: a code for a short-lived user token, or a user token for a long-lived one. */
export const exchangeToken = (context: SimulationContext<MetaState>, params: GraphParams): object => {
    checkApp(context, params)
    const long = textOf(params, "grant_type") === "fb_exchange_token"
    const source = long ? resolveToken(context, requiredText(params, "fb_exchange_token")) : takeCode(context, params)
    if (long && "kind" in source && source.kind !== "user")
        throw badParameter("fb_exchange_token must be a user token.")
    const seconds = long ? LONG_SECONDS : SHORT_SECONDS
    const { profileId, pageIds, scopes } = source
    const token = issueToken(context, { kind: "user", profileId, pageIds, scopes, seconds })
    return { access_token: token.token, token_type: "bearer", expires_in: seconds }
}

const unix = (iso: string | null): number => (iso === null ? 0 : Math.floor(Date.parse(iso) / 1000))

/** `GET /debug_token`, asked with the app token `id|secret` or any live token. */
export const debugToken = (
    context: SimulationContext<MetaState>,
    params: GraphParams,
    presented: string | null,
): object => {
    const { appId = "", appSecret = "" } = context.settings.values
    if (presented !== `${appId}|${appSecret}`) resolveToken(context, presented)
    const input = requiredText(params, "input_token")
    const wanted = same(input, context.settings.values.pageToken ?? "") ? READY_STATE_ENTRY : input
    const found = context.state.tokens.find((token) => same(token.token, wanted))
    if (!found || expired(found, context.now()))
        return {
            data: {
                is_valid: false,
                scopes: [],
                error: { code: 190, message: found ? "Session has expired." : "Invalid OAuth access token." },
            },
        }
    const page = found.kind === "page" ? { profile_id: found.pageIds[0] } : {}
    return {
        data: {
            app_id: appId,
            type: found.kind.toUpperCase(),
            application: META_COPY.appName,
            expires_at: unix(found.expiresAt),
            is_valid: true,
            scopes: found.scopes,
            user_id: found.profileId ?? "0",
            ...page,
        },
    }
}

/** How long a one-time code lives. */
export const codeExpiry = (now: Date): string => new Date(now.getTime() + CODE_MS).toISOString()
