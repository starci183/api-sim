import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { AgodaBooking, AgodaConversation, AgodaMessage, AgodaState } from "./agoda.contracts"
import { agodaData, agodaRefusal, AGODA_MESSAGING, uuidOf } from "./agoda-answer.policy"
import { addMessage, conversationOf } from "./agoda-chat.policy"
import { hasLivingToken } from "./agoda-token.policy"
import { agodaSendSchema } from "./agoda.schema"

const PAGE = 50
const PROPERTY_ID = /^[1-9]\d{0,9}$/
const PROPERTY_MAX = 2_147_483_647
const BOOKING_REFERENCE = /^[1-9]\d{0,14}$/
/** The two limits of a text: UTF-16 code units and modified UTF-8 bytes. */
const MAX_UNITS = 2800
const MAX_BYTES = 2984

/** The work of one call that is signed in and names the property of this shop. */
type AgodaWork = (
    request: SimulationRequest,
    context: SimulationContext<AgodaState>,
    ruid: string,
) => SimulationResponse

const guard = (
    request: SimulationRequest,
    context: SimulationContext<AgodaState>,
    ruid: string,
    query: ReadonlyArray<string>,
): SimulationResponse | null => {
    if (!hasLivingToken(request, context))
        return agodaRefusal(ruid, 401, "AUTHENTICATION_REQUIRED", "Authentication is required")
    const property = request.params.propertyId ?? ""
    if (!PROPERTY_ID.test(property) || Number(property) > PROPERTY_MAX)
        return agodaRefusal(ruid, 400, "INVALID_REQUEST", "property_id is not valid", "property_id")
    const unknown = [...request.query.keys()].find((name) => !query.includes(name))
    if (unknown !== undefined)
        return agodaRefusal(ruid, 400, "INVALID_REQUEST", `Unknown parameter ${unknown}`, unknown)
    if (property !== context.settings.values.propertyId)
        return agodaRefusal(ruid, 403, "PROPERTY_ACCESS_DENIED", "No access to this property")
    return null
}

/** A messaging route under `/properties/:propertyId`; `query` names the parameters it takes. */
const route = (
    method: "GET" | "POST" | "PUT",
    path: string,
    query: ReadonlyArray<string>,
    work: AgodaWork,
): SimulationRoute<AgodaState> => ({
    method,
    pattern: `${AGODA_MESSAGING}/properties/:propertyId${path}`,
    access: "token",
    handle: (request, context) => {
        const ruid = uuidOf(context.randomHex(32))
        return guard(request, context, ruid, query) ?? work(request, context, ruid)
    },
})

const pageId = (offset: number): string => Buffer.from(`o${offset}`).toString("base64url")

/** The offset a `page_id` stands for, or null when it is none of ours. */
const offsetOf = (query: URLSearchParams): number | null => {
    const given = query.get("page_id")
    if (given === null) return 0
    const found = /^o(\d{1,9})$/.exec(Buffer.from(given, "base64url").toString("utf8"))
    return found ? Number(found[1]) : null
}

const badPage = (ruid: string): SimulationResponse =>
    agodaRefusal(ruid, 400, "INVALID_PAGE_ID", "page_id is not valid", "page_id")

const messageJson = (message: AgodaMessage): Record<string, unknown> => ({
    message_id: message.id,
    message_type: message.type,
    content: message.content,
    timestamp: message.at,
    sender_type: message.sender,
    attributes: {},
    attachment_ids: message.attachmentIds,
})

const isWritable = (conversation: AgodaConversation, context: SimulationContext<AgodaState>): boolean =>
    Date.parse(conversation.writableUntil) > context.now().getTime()

const conversationJson = (
    conversation: AgodaConversation,
    context: SimulationContext<AgodaState>,
    messages: ReadonlyArray<AgodaMessage>,
): Record<string, unknown> => ({
    conversation_id: conversation.id,
    conversation_reference: conversation.bookingId,
    conversation_type: "reservation",
    access: isWritable(conversation, context) ? "read_write" : "read_only",
    participants: [
        { type: "property", unread_messages_count: conversation.unread.property },
        { type: "guest", unread_messages_count: conversation.unread.guest },
    ],
    messages: messages.map((message) => messageJson(message)),
})

const activity = (conversation: AgodaConversation): string => conversation.messages.at(-1)?.at ?? ""

const list: AgodaWork = (request, context, ruid) => {
    const offset = offsetOf(request.query)
    if (offset === null) return badPage(ruid)
    const all = context.state.conversations.toSorted((left, right) => activity(right).localeCompare(activity(left)))
    const next = offset + PAGE
    return agodaData(ruid, {
        ok: true,
        next_page_id: next < all.length ? pageId(next) : null,
        conversations: all
            .slice(offset, next)
            .map((conversation) => conversationJson(conversation, context, conversation.messages.slice(-1))),
    })
}

/** The newest messages first paged, each page in the order they were written. */
const pageOf = (conversation: AgodaConversation, offset: number): ReadonlyArray<AgodaMessage> => {
    const end = Math.max(0, conversation.messages.length - offset)
    return conversation.messages.slice(Math.max(0, end - PAGE), end)
}

const found = (request: SimulationRequest, context: SimulationContext<AgodaState>): AgodaConversation | undefined =>
    context.state.conversations.find(({ id }) => id === request.params.conversationId)

const notFound = (ruid: string): SimulationResponse =>
    agodaRefusal(ruid, 404, "RESOURCE_NOT_FOUND", "Resource not found")

const read: AgodaWork = (request, context, ruid) => {
    const offset = offsetOf(request.query)
    if (offset === null) return badPage(ruid)
    const conversation = found(request, context)
    if (!conversation) return notFound(ruid)
    const next = offset + PAGE
    return agodaData(ruid, {
        ok: true,
        next_page_id: next < conversation.messages.length ? pageId(next) : null,
        conversation: conversationJson(conversation, context, pageOf(conversation, offset)),
    })
}

const byReservation: AgodaWork = (request, context, ruid) => {
    const reference = request.query.get("conversation_reference") ?? ""
    if (!BOOKING_REFERENCE.test(reference))
        return agodaRefusal(
            ruid,
            400,
            "INVALID_REQUEST",
            "conversation_reference is not valid",
            "conversation_reference",
        )
    const booking = context.state.bookings.find(({ id }: AgodaBooking) => id === reference)
    if (!booking) return notFound(ruid)
    const conversation = conversationOf(context, booking)
    return agodaData(ruid, {
        ok: true,
        next_page_id: null,
        conversation: conversationJson(conversation, context, pageOf(conversation, 0)),
    })
}

const unitBytes = (unit: number): number => {
    if (unit > 0 && unit < 0x80) return 1
    return unit < 0x800 ? 2 : 3
}

/** Bytes of a text in modified UTF-8, where a character beyond the basic plane takes two surrogates of three. */
const modifiedBytes = (text: string): number =>
    text.split("").reduce((total, unit) => total + unitBytes(unit.codePointAt(0) ?? 0), 0)

const parsedBody = (request: SimulationRequest): unknown => {
    try {
        const value: unknown = JSON.parse(request.rawBody.toString("utf8"))
        return value
    } catch (error) {
        if (error instanceof SyntaxError) return null
        throw error
    }
}

const send: AgodaWork = (request, context, ruid) => {
    const conversation = found(request, context)
    if (!conversation) return notFound(ruid)
    const json = (request.headers["content-type"] ?? "").startsWith("application/json")
    const body = agodaSendSchema.safeParse(json ? parsedBody(request) : null)
    if (!body.success) {
        const field = body.error.issues[0]?.path.join(".") ?? "message"
        return agodaRefusal(ruid, 400, "INVALID_REQUEST", "The request body is not valid", field || "message")
    }
    const { content = "", attachment_ids: attachmentIds = [] } = body.data.message
    if (content === "" && attachmentIds.length === 0)
        return agodaRefusal(ruid, 400, "INVALID_REQUEST", "The message is empty", "message.content")
    if (content.length > MAX_UNITS || modifiedBytes(content) > MAX_BYTES)
        return agodaRefusal(ruid, 413, "MESSAGE_TOO_LARGE", "The message is too large", "message.content")
    if (!isWritable(conversation, context))
        return agodaRefusal(ruid, 403, "CONVERSATION_READ_ONLY", "The conversation is read only")
    const message = addMessage(context, conversation, { sender: "property", content, attachmentIds })
    return agodaData(
        ruid,
        { ok: true, message_id: message.id, guest_has_account: true, attachment_ids: attachmentIds },
        202,
    )
}

const markRead: AgodaWork = (request, context, ruid) => {
    const conversation = found(request, context)
    if (!conversation) return notFound(ruid)
    conversation.unread.property = 0
    return { status: 204, headers: { "x-request-id": ruid } }
}

/** The calls of the messaging API. */
export const AGODA_MESSAGE_ROUTES: ReadonlyArray<SimulationRoute<AgodaState>> = [
    route("GET", "/conversations", ["page_id"], list),
    route("GET", "/conversations/type/reservation", ["conversation_reference"], byReservation),
    route("GET", "/conversations/:conversationId", ["page_id"], read),
    route("POST", "/conversations/:conversationId", [], send),
    route("PUT", "/conversations/:conversationId/read", [], markRead),
]
