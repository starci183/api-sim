import { numericId, scopedIdOf } from "./ids.policy"
import type { MetaComment, MetaConversation, MetaPost, MetaState } from "./meta.contracts"
import { SEED_CHATS, SEED_FORM, SEED_PAGE, SEED_POSTS, type SeedChat, type SeedPost } from "./seed.templates"
import { ALL_SCOPES, READY_STATE_ENTRY } from "./tokens.policy"

const MINUTE = 60_000

const before = (now: Date, minutes: number): string => new Date(now.getTime() - minutes * MINUTE).toISOString()

const conversation = (now: Date, chat: SeedChat, index: number): MetaConversation => {
    const { profileId, platform, lines } = chat
    const messages = lines.map((line, order) => ({
        id: `${platform === "instagram" ? "aWdf" : "m_"}seed${index}${order}`,
        from: line.from,
        text: line.text,
        attachments: [],
        at: before(now, 60 - index * 10 - order),
        deliveredAt: line.from === "page" ? before(now, 59 - index * 10) : null,
        readAt: null,
        commentId: null,
        deliveryId: null,
    }))
    return {
        id: `t_${numericId("conversation", String(index))}`,
        platform,
        pageId: SEED_PAGE.id,
        profileId,
        scopedId: scopedIdOf(platform, SEED_PAGE.id, profileId),
        lastCustomerAt: messages.findLast((message) => message.from === "customer")?.at ?? null,
        blocked: false,
        messages,
    }
}

/** A data address, since the seed cannot know the port the media is served on. */
const SEED_PICTURE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Crect width='320' height='320' fill='%2394a3b8'/%3E%3C/svg%3E"

const post = (now: Date, source: SeedPost, index: number): MetaPost => {
    const instagram = source.platform === "instagram"
    const serial = numericId("seed-post", String(index))
    const id = instagram ? `17${serial}` : `${SEED_PAGE.id}_${serial}`
    const comments = source.comments.map((comment, order): MetaComment => ({
        id: instagram ? `18${numericId("seed-comment", id, String(order))}` : `${serial}_${order + 1}`,
        parentId: null,
        profileId: comment.profileId,
        message: comment.message,
        hidden: false,
        at: before(now, 30 - order),
        editedAt: null,
    }))
    return {
        id,
        platform: source.platform,
        pageId: SEED_PAGE.id,
        message: source.message,
        attachments: source.picture ? [{ type: "image", url: SEED_PICTURE }] : [],
        status: "published",
        scheduledFor: null,
        at: before(now, 120 + index * 600),
        madeByApp: false,
        likes: source.likes,
        comments,
    }
}

/** The sample data of a fresh simulator; no webhook field is subscribed yet, as at a new app. */
export const metaSeed = (now: Date): MetaState => ({
    pages: [{ ...SEED_PAGE, subscribedFields: [] }],
    conversations: SEED_CHATS.map((chat, index) => conversation(now, chat, index)),
    posts: SEED_POSTS.map((source, index) => post(now, source, index)),
    containers: [],
    media: [],
    uploads: [],
    leadForms: [{ ...SEED_FORM, pageId: SEED_PAGE.id }],
    leads: [],
    signInRequests: [],
    codes: [],
    tokens: [
        {
            token: READY_STATE_ENTRY,
            kind: "page",
            profileId: null,
            pageIds: [SEED_PAGE.id],
            scopes: ALL_SCOPES,
            expiresAt: null,
            valid: true,
        },
    ],
    webhookVerified: null,
})
