import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type {
    ExpediaCreationFilters,
    ExpediaIdArgs,
    ExpediaListOrder,
    ExpediaNode,
    ExpediaPage,
    ExpediaRoots,
    ExpediaArgs,
} from "./expedia-api.contracts"
import type { ExpediaMessage, ExpediaState, ExpediaThread } from "./expedia.contracts"
import { ExpediaErrorCode } from "./errors/expedia.error"
import { postMessage } from "./expedia-chat.policy"
import { expediaRefused } from "./expedia-input.policy"
import { cursorOf, positionOf } from "./expedia-query.policy"
import { reservationOf } from "./expedia-reservation.policy"

type Context = SimulationContext<ExpediaState>

const MOST = 50
const DAY_MS = 86_400_000
const RANGE_DAYS = 30
const PAST_DAYS = 365

/** The page arguments of a list of messages or threads. */
export interface ExpediaListArgs {
    /** Records per page. */
    readonly limit?: number | null
    /** The cursor of the page. */
    readonly cursor?: string | null
    /** Which way round. */
    readonly orderBy?: ExpediaListOrder | null
}

/** The `filters` of the property lists. */
export interface ExpediaDatedArgs extends ExpediaListArgs {
    /** What to keep. */
    readonly filters: ExpediaCreationFilters
}

/** One page of an already ordered list. */
export const pageOf = <T>(items: ReadonlyArray<T>, args: ExpediaListArgs): ExpediaPage<T> => {
    const limit = args.limit ?? 10
    if (limit < 1 || limit > MOST) throw expediaRefused(`limit must be 1 to ${MOST}.`)
    const start = positionOf(args.cursor)
    const elements = items.slice(start, start + limit)
    const next = start + elements.length
    return { elements, totalCount: items.length, cursor: next < items.length ? cursorOf(next) : null }
}

/** What has a creation time. */
interface Created {
    /** ISO 8601 UTC time it was made. */
    readonly createdAt: string
}

const dated = <T extends Created>(
    context: Context,
    items: ReadonlyArray<T>,
    args: ExpediaDatedArgs,
): ReadonlyArray<T> => {
    const { from, to, operator } = args.filters.creationDateTime
    const start = Date.parse(from)
    const end = Date.parse(to)
    if (Number.isNaN(start + end) || start > end || end - start > RANGE_DAYS * DAY_MS)
        throw expediaRefused("The creationDateTime range must be at most 30 days.")
    if (start < context.now().getTime() - PAST_DAYS * DAY_MS)
        throw expediaRefused("Only the last year can be retrieved.")
    const edge = operator === "EXCLUSIVE" ? 1 : 0
    const sign = args.orderBy?.order === "DESC" ? -1 : 1
    return items
        .filter(({ createdAt }) => Date.parse(createdAt) >= start + edge && Date.parse(createdAt) <= end - edge)
        .toSorted((left, right) => sign * left.createdAt.localeCompare(right.createdAt))
}

const messageView = (context: Context, thread: ExpediaThread, message: ExpediaMessage) => ({
    id: message.id,
    body: { value: message.body },
    attachments: [],
    creationDateTimeUtc: message.createdAt,
    fromRole: message.fromRole,
    reviewStatus: message.reviewStatus,
    type: message.type,
    messageThread: () => threadView(context, thread),
})

const threadMessages = (context: Context, thread: ExpediaThread, args: ExpediaListArgs) => {
    const ordered = args.orderBy?.order === "DESC" ? thread.messages.toReversed() : thread.messages
    const page = pageOf(ordered, args)
    return { ...page, elements: page.elements.map((message) => messageView(context, thread, message)) }
}

const threadView = (context: Context, thread: ExpediaThread): Record<string, unknown> => {
    const reservation = reservationOf(context, thread.reservationId)
    return {
        id: thread.id,
        creationDateTimeUtc: thread.createdAt,
        primaryTraveler: { firstName: reservation.firstName, lastName: reservation.lastName },
        property: { id: context.state.propertyId, name: context.state.propertyName, ids: [] },
        reservationSummary: {
            id: reservation.uuid,
            adultCount: reservation.adultCount,
            childCount: 0,
            petCount: 0,
            checkInDate: reservation.checkInDate,
            checkOutDate: reservation.checkOutDate,
            alternativeIds: {
                itineraryReference: `76${reservation.id}`,
                supplierId: reservation.confirmationCode ?? reservation.id,
            },
        },
        messages: (args: ExpediaListArgs) => threadMessages(context, thread, args),
    }
}

const threadById = (context: Context, id: string): ExpediaThread => {
    const found = context.state.threads.find((thread) => thread.id === id)
    if (!found) throw expediaRefused(`id: ${id} not found.`, ExpediaErrorCode.Missing)
    return found
}

/** `messageThreads` of a property. */
export const propertyThreads = (context: Context, args: ExpediaDatedArgs): ExpediaPage<ExpediaNode> => {
    const page = pageOf(dated(context, context.state.threads, args), args)
    return { ...page, elements: page.elements.map((thread) => threadView(context, thread)) }
}

/** `messages` of a property, the oldest first. */
export const propertyMessages = (context: Context, args: ExpediaDatedArgs): ExpediaPage<ExpediaNode> => {
    const all = context.state.threads.flatMap((thread) =>
        thread.messages.map((message) => ({ thread, message, createdAt: message.createdAt })),
    )
    const page = pageOf(dated(context, all, args), args)
    return { ...page, elements: page.elements.map(({ thread, message }) => messageView(context, thread, message)) }
}

/** The send input of the schema. */
export interface ExpediaSendInput {
    /** The attachments; none can be uploaded here. */
    readonly attachmentIds?: ReadonlyArray<string> | null
    /** The words. */
    readonly body?: string | null
    /** Given back as sent. */
    readonly clientMutationId?: string | null
    /** The thread. */
    readonly messageThreadId: string
}

const send = (context: Context, input: ExpediaSendInput) => {
    const thread = threadById(context, input.messageThreadId)
    if (input.attachmentIds && input.attachmentIds.length > 0)
        throw expediaRefused("There is no attachment with that id.")
    const body = input.body?.trim() ?? ""
    if (!body) throw expediaRefused("A message needs a body or an attachment.")
    const posted = postMessage(context, reservationOf(context, thread.reservationId), {
        fromRole: "SUPPLIER",
        type: "FREE_TEXT",
        body,
    })
    return { clientMutationId: input.clientMutationId ?? null, messageId: posted.message.id }
}

/** The messaging queries and the mutation at the root. */
export const inboxRoots = (context: Context): ExpediaRoots => ({
    message: ({ id }: ExpediaIdArgs) => {
        const thread = context.state.threads.find((held) => held.messages.some((message) => message.id === id))
        const message = thread?.messages.find((held) => held.id === id)
        return thread && message ? messageView(context, thread, message) : null
    },
    messageThread: ({ id }: ExpediaIdArgs) => threadView(context, threadById(context, id)),
    sendMessage: ({ input }: ExpediaArgs<ExpediaSendInput>) => send(context, input),
})
