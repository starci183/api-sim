import type { SimulationResponse } from "@modules/platform/simulation-vendor"
import { MetaError, MetaErrorCode } from "./errors/meta.error"

/** How one refusal looks on the wire. */
export interface GraphErrorShape {
    /** The HTTP status; the docs do not publish it per code (plan section 15). */
    readonly status: number
    /** The Graph error code. */
    readonly code: number
    /** The Graph error subcode, when the error has one. */
    readonly subcode?: number
    /** The Graph error type. */
    readonly type: string
    /** The sentence before the detail. */
    readonly message: string
}

const AUTH = "OAuthException"

// a control action never travels on the Graph wire: these only name the refusal for the screen
const ACTION_REFUSED: GraphErrorShape = { status: 400, code: 100, type: AUTH, message: "Invalid action." }

/** The wire shape of every refusal. */
export const GRAPH_ERRORS: Readonly<Record<MetaErrorCode, GraphErrorShape>> = {
    [MetaErrorCode.TokenExpired]: {
        status: 400,
        code: 190,
        subcode: 463,
        type: AUTH,
        message: "Error validating access token: Session has expired.",
    },
    [MetaErrorCode.TokenInvalid]: { status: 400, code: 190, type: AUTH, message: "Invalid OAuth access token." },
    [MetaErrorCode.MissingObject]: {
        status: 400,
        code: 100,
        subcode: 33,
        type: "GraphMethodException",
        message: "Unsupported request. Object does not exist, cannot be loaded or does not support this operation.",
    },
    [MetaErrorCode.Parameter]: { status: 400, code: 100, type: AUTH, message: "(#100) Invalid parameter." },
    // The status of the next two is unknown; 400 is chosen.
    [MetaErrorCode.OutsideWindow]: {
        status: 400,
        code: 10,
        subcode: 2534022,
        type: AUTH,
        message: "(#10) This message is sent outside of allowed window.",
    },
    [MetaErrorCode.Blocked]: {
        status: 400,
        code: 551,
        subcode: 1545041,
        type: AUTH,
        message: "(#551) This person isn't available right now.",
    },
    [MetaErrorCode.Permission]: { status: 403, code: 200, type: AUTH, message: "(#200) Missing permission." },
    [MetaErrorCode.AppRate]: { status: 400, code: 4, type: AUTH, message: "(#4) Application request limit reached." },
    [MetaErrorCode.PageRate]: { status: 400, code: 32, type: AUTH, message: "(#32) Page request limit reached." },
    [MetaErrorCode.CallRate]: {
        status: 400,
        code: 613,
        type: AUTH,
        message: "(#613) Calls to this api have exceeded the rate limit.",
    },
    // The code of a second private reply is a guess.
    [MetaErrorCode.AlreadyReplied]: {
        status: 400,
        code: 10900,
        type: AUTH,
        message: "(#10900) Activity already replied to.",
    },
    [MetaErrorCode.MediaNotReady]: {
        status: 400,
        code: 9007,
        subcode: 2207027,
        type: AUTH,
        message: "Media ID is not available.",
    },
    // Never travels on the Graph wire: the control API answers it.
    [MetaErrorCode.ActionInput]: { status: 400, code: 100, type: AUTH, message: "Invalid action." },
    [MetaErrorCode.AccountNotChosen]: ACTION_REFUSED,
    [MetaErrorCode.PageMissing]: ACTION_REFUSED,
    [MetaErrorCode.ProfileMissing]: ACTION_REFUSED,
    [MetaErrorCode.ConversationMissing]: ACTION_REFUSED,
    [MetaErrorCode.PostMissing]: ACTION_REFUSED,
    [MetaErrorCode.CommentMissing]: ACTION_REFUSED,
    [MetaErrorCode.PictureRefused]: ACTION_REFUSED,
    [MetaErrorCode.CustomerBlockedPage]: ACTION_REFUSED,
    [MetaErrorCode.ParentElsewhere]: ACTION_REFUSED,
    [MetaErrorCode.OwnCommentHidden]: ACTION_REFUSED,
    [MetaErrorCode.LeadFormMissing]: ACTION_REFUSED,
    [MetaErrorCode.PageClosed]: ACTION_REFUSED,
    [MetaErrorCode.AppConnected]: ACTION_REFUSED,
}

/** The `{"error": …}` answer of a refusal. */
export const graphErrorResponse = (error: MetaError, trace: string): SimulationResponse => {
    const shape = GRAPH_ERRORS[error.code]
    const raw = error.params?.detail
    const detail = typeof raw === "string" ? raw : ""
    return {
        status: shape.status,
        json: {
            error: {
                message: detail === "" ? shape.message : `${shape.message} ${detail}`,
                type: shape.type,
                code: shape.code,
                ...(shape.subcode === undefined ? {} : { error_subcode: shape.subcode }),
                fbtrace_id: trace,
            },
        },
    }
}

/** The 500 of the Graph API: a transient unknown error. */
export const graphServerError = (): SimulationResponse => ({
    status: 500,
    json: {
        error: {
            message: "An unexpected error has occurred. Please retry your request later.",
            type: AUTH,
            is_transient: true,
            code: 2,
            fbtrace_id: "simulated500",
        },
    },
})

/** A refusal with what was wrong about it. */
export const graphError = (code: MetaErrorCode, detail = ""): MetaError => new MetaError({ code, params: { detail } })

/** A wrong body of a control action; `sentence` is shown to the person. */
export const actionInput = (sentence: string, code: MetaErrorCode = MetaErrorCode.ActionInput): MetaError =>
    graphError(code, sentence)

/** A wrong or missing parameter. */
export const badParameter = (detail: string): MetaError => graphError(MetaErrorCode.Parameter, detail)

/** An object nobody has. */
export const missingObject = (id: string): MetaError => graphError(MetaErrorCode.MissingObject, `Id: ${id}`)

/** The calls of the running hour that the limits count. */
export interface GraphUsage {
    /** Calls the app made in the running hour. */
    readonly appCalls: number
    /** Calls against one Page in the running hour. */
    readonly pageCalls: number
    /** Messages one Page sent in the running hour. */
    readonly pageMessages: number
}

/** The limits an hour; Meta computes its own from the audience, so these numbers are invented. */
export const GRAPH_LIMITS: GraphUsage = { appCalls: 10_000, pageCalls: 4800, pageMessages: 600 }

/** The refusal a usage earns, or null while it stays within the limits. */
export const rateRefusal = (usage: GraphUsage): MetaError | null => {
    if (usage.appCalls > GRAPH_LIMITS.appCalls) return graphError(MetaErrorCode.AppRate)
    if (usage.pageCalls > GRAPH_LIMITS.pageCalls) return graphError(MetaErrorCode.PageRate)
    if (usage.pageMessages > GRAPH_LIMITS.pageMessages) return graphError(MetaErrorCode.CallRate)
    return null
}
