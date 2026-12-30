import { buildSchema, execute, parse, validate, type DocumentNode, type GraphQLError } from "graphql"
import { isRecord, readJson } from "@modules/platform/primitives"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { ExpediaIdArgs, ExpediaNode, ExpediaPropertyArgs, ExpediaRoots } from "./expedia-api.contracts"
import type { ExpediaState } from "./expedia.contracts"
import { ExpediaError, ExpediaErrorCode } from "./errors/expedia.error"
import { expediaErrors, expediaExpired } from "./expedia-answer.policy"
import { feedbackRoots, propertyReviews, propertyScores } from "./expedia-feedback.policy"
import { inboxRoots, propertyMessages, propertyThreads } from "./expedia-inbox.policy"
import { expediaRefused } from "./expedia-input.policy"
import { reservationMutations } from "./expedia-mutation.policy"
import { notificationRoots } from "./expedia-notification.policy"
import { reservationQuery, reservationsPage } from "./expedia-query.policy"
import { EXPEDIA_RESERVATION_SDL } from "./expedia-schema.templates"
import { EXPEDIA_TALK_SDL } from "./expedia-talk-schema.templates"
import { hasLivingToken } from "./expedia-token.policy"

/** The path of the Lodging Supply GraphQL API. */
export const EXPEDIA_GRAPHQL_PATH = "/supply/lodging/graphql"

const SCHEMA = buildSchema(`${EXPEDIA_RESERVATION_SDL}${EXPEDIA_TALK_SDL}`)
const NOTE = "The schema of the simulator holds the reservation, message, review and notification parts only."

type Context = SimulationContext<ExpediaState>

const property = (context: Context, args: ExpediaPropertyArgs): ExpediaNode => {
    if (args.idSource && args.idSource !== "EXPEDIA")
        throw expediaRefused(
            "Invalid ID. An ID with the IDType of 'Supplier' does not exist or you do not have permission to access it.",
        )
    if (args.id !== context.state.propertyId)
        throw expediaRefused("Supplier not found or not fully onboarded.", ExpediaErrorCode.Missing)
    return {
        id: context.state.propertyId,
        ids: [{ id: context.state.propertyId, idSource: "EXPEDIA" }],
        name: context.state.propertyName,
        reservations: (page: Parameters<typeof reservationsPage>[1]) => reservationsPage(context, page),
        messageThreads: (page: Parameters<typeof propertyThreads>[1]) => propertyThreads(context, page),
        messages: (page: Parameters<typeof propertyMessages>[1]) => propertyMessages(context, page),
        reviews: (page: Parameters<typeof propertyReviews>[1]) => propertyReviews(context, page),
        aggregatedReviews: (asked: Parameters<typeof propertyScores>[1]) => propertyScores(context, asked),
    }
}

const rootsOf = (context: Context): ExpediaRoots => ({
    property: (args: ExpediaPropertyArgs) => property(context, args),
    reservation: ({ id }: ExpediaIdArgs) => reservationQuery(context, id),
    ...reservationMutations(context),
    ...inboxRoots(context),
    ...feedbackRoots(context),
    ...notificationRoots(context),
})

const errorView = ({ message, path, locations, originalError }: GraphQLError) => {
    const refusal = originalError instanceof ExpediaError ? originalError : null
    const fallback = originalError === undefined ? "BAD_USER_INPUT" : "INTERNAL_SERVER_ERROR"
    const code = refusal?.code === ExpediaErrorCode.Missing ? "NOT_FOUND" : "BAD_USER_INPUT"
    return {
        message: refusal ? String(refusal.params?.message ?? refusal.code) : message,
        ...(locations ? { locations } : {}),
        ...(path ? { path } : {}),
        extensions: { code: refusal ? code : fallback },
    }
}

/** The body of a GraphQL call over HTTP. */
interface GraphqlCall {
    readonly query: string
    readonly variables: Record<string, unknown>
    readonly operationName: string | null
}

const callOf = (rawBody: Buffer): GraphqlCall | null => {
    const body = readJson(rawBody.toString("utf8"))
    if (!isRecord(body) || typeof body.query !== "string") return null
    return {
        query: body.query,
        variables: isRecord(body.variables) ? body.variables : {},
        operationName: typeof body.operationName === "string" ? body.operationName : null,
    }
}

const run = async (call: GraphqlCall, document: DocumentNode, context: Context): Promise<SimulationResponse> => {
    const invalid = validate(SCHEMA, document)
    if (invalid.length > 0)
        return {
            status: 200,
            json: {
                errors: invalid.map(({ message, locations }) => ({
                    message,
                    locations,
                    extensions: { code: "GRAPHQL_VALIDATION_FAILED" },
                })),
            },
            note: NOTE,
        }
    const result = await execute({
        schema: SCHEMA,
        document,
        rootValue: rootsOf(context),
        variableValues: call.variables,
        operationName: call.operationName,
    })
    return {
        status: 200,
        headers: { "content-type": "application/json" },
        json: {
            data: result.data,
            ...(result.errors ? { errors: result.errors.map((error) => errorView(error)) } : {}),
        },
    }
}

const handle = async (request: SimulationRequest, context: Context): Promise<SimulationResponse> => {
    if (!hasLivingToken(request, context)) return expediaExpired(request)
    const call = callOf(request.rawBody)
    if (call === null) return expediaErrors(400, "BAD_REQUEST", "The body must be JSON with a query.")
    const [parsed] = await Promise.allSettled([Promise.resolve().then(() => parse(call.query))])
    if (parsed.status === "rejected") {
        const reason: unknown = parsed.reason
        const message = reason instanceof Error ? reason.message : "Syntax Error"
        return expediaErrors(400, "GRAPHQL_PARSE_FAILED", message)
    }
    const answer = await run(call, parsed.value, context)
    return { ...answer, headers: { ...answer.headers, "transaction-id": context.randomHex(32) } }
}

/** The one endpoint of the Lodging Supply GraphQL API. */
export const EXPEDIA_GRAPHQL_ROUTE: SimulationRoute<ExpediaState> = {
    method: "POST",
    pattern: EXPEDIA_GRAPHQL_PATH,
    access: "token",
    handle,
}
