import { MetaErrorCode } from "./errors/meta.error"
import { actionInput } from "./errors.policy"
import type { SimulationContext, SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import type { MetaState, MetaSignInRequest } from "./meta.contracts"
import { ALL_SCOPES, codeExpiry } from "./tokens.policy"

const plain = (status: number, body: string): SimulationResponse => ({
    status,
    headers: { "content-type": "text/plain; charset=utf-8" },
    body,
})

const isWebAddress = (value: string): boolean =>
    URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol)

/** `GET /dialog/oauth`: keeps what the app asked and sends the browser to the sign-in screen; a wrong app goes nowhere. */
export const openSignIn = (request: SimulationRequest, context: SimulationContext<MetaState>): SimulationResponse => {
    const { query } = request
    const clientId = query.get("client_id") ?? ""
    const redirectUri = query.get("redirect_uri") ?? ""
    if (clientId !== context.settings.values.appId) return plain(400, "Sign-in refused: client_id is not this app.")
    if (!isWebAddress(redirectUri)) return plain(400, "Sign-in refused: redirect_uri must be an http or https URL.")
    const scopes = (query.get("scope") ?? "").split(/[ ,]/).filter((scope) => scope !== "")
    const found: MetaSignInRequest = {
        id: context.randomHex(24),
        clientId,
        redirectUri,
        state: query.get("state"),
        scopes,
        at: context.now().toISOString(),
    }
    context.state.signInRequests = [...context.state.signInRequests, found].slice(-50)
    return { status: 302, headers: { location: context.screenUrl(`/meta/login?request=${found.id}`) } }
}

/** What the person chose on the sign-in page. */
export interface SignInAnswer {
    /** Sign-in screen being answered. */
    readonly requestId: string
    /** False sends the browser back with a refusal. */
    readonly allow: boolean
    /** Person signing in; null when the screen sent none. */
    readonly profileId: string | null
    /** Pages ticked on the screen; null when it sent no list. */
    readonly pageIds: ReadonlyArray<string> | null
    /** Permissions ticked on the screen; null when it sent no list. */
    readonly scopes: ReadonlyArray<string> | null
}

/** Answers the sign-in page: the address the browser returns to, always the `redirect_uri` of the request. */
export const answerSignIn = (context: SimulationContext<MetaState>, answer: SignInAnswer): string => {
    const request = context.state.signInRequests.find((candidate) => candidate.id === answer.requestId)
    if (!request)
        throw actionInput("This sign-in request is gone. Start the sign-in again in the app.", MetaErrorCode.PageClosed)
    const url = new URL(request.redirectUri)
    if (answer.allow) {
        const profile = context.profiles.find((candidate) => candidate.id === answer.profileId)
        if (!profile) throw actionInput("Choose a sample account.", MetaErrorCode.AccountNotChosen)
        const code = `AQsim${context.randomHex(48)}`
        const requested = request.scopes.length > 0 ? request.scopes : ALL_SCOPES
        const pages = context.state.pages.map((page) => page.id)
        context.state.codes.push({
            code,
            redirectUri: request.redirectUri,
            profileId: profile.id,
            pageIds: (answer.pageIds ?? pages).filter((id) => pages.includes(id)),
            scopes: (answer.scopes ?? requested).filter((scope) => requested.includes(scope)),
            expiresAt: codeExpiry(context.now()),
        })
        url.searchParams.set("code", code)
    } else {
        url.searchParams.set("error", "access_denied")
        url.searchParams.set("error_reason", "user_denied")
        url.searchParams.set("error_description", "Permissions error")
    }
    if (request.state !== null) url.searchParams.set("state", request.state)
    context.state.signInRequests = context.state.signInRequests.filter((candidate) => candidate !== request)
    return url.toString()
}
