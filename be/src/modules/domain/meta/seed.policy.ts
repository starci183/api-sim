import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { numericId, scopedIdOf } from "./ids.policy"
import type { MetaAttachment, MetaComment, MetaConversation, MetaPage, MetaPost, MetaState } from "./meta.contracts"
import { SEED_CHATS, SEED_PAGE, SEED_POSTS, type SeedChat, type SeedPost } from "./seed.templates"
import { formOfShop, pageOfShop, renamePage } from "./shop-page.policy"
import { ALL_SCOPES, READY_STATE_ENTRY } from "./tokens.policy"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Content = Exclude<Opening["content"], "sample">

type OldConversation = Content["conversations"][number]

type OldPost = Content["posts"][number]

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

const oldPicture = (picture: string | null): Array<MetaAttachment> =>
    picture === null ? [] : [{ type: "image", url: picture }]

/** An old conversation of a loaded file; the customer has read what the Page wrote. */
const oldConversation = (page: MetaPage, chat: OldConversation): MetaConversation => {
    const platform = chat.on === "instagram" ? "instagram" : "messenger"
    const messages = chat.messages.map((message, order) => ({
        id: `${platform === "instagram" ? "aWdf" : "m_"}old${numericId(page.id, platform, chat.personId, String(order))}`,
        from: message.from === "customer" ? ("customer" as const) : ("page" as const),
        text: message.text === "" ? null : message.text,
        attachments: oldPicture(message.picture),
        at: message.at,
        deliveredAt: message.from === "customer" ? null : message.at,
        readAt: message.from === "customer" ? null : message.at,
        commentId: null,
        deliveryId: null,
    }))
    return {
        id: `t_${numericId("conversation", page.id, platform, chat.personId)}`,
        platform,
        pageId: page.id,
        profileId: chat.personId,
        scopedId: scopedIdOf(platform, page.id, chat.personId),
        lastCustomerAt: messages.findLast((message) => message.from === "customer")?.at ?? null,
        blocked: false,
        messages,
    }
}

/** An old post of a loaded file with its comments and their answers. */
const oldPost = (page: MetaPage, source: OldPost, index: number): MetaPost => {
    const instagram = source.on === "instagram"
    const serial = numericId("old-post", page.id, String(index))
    const id = instagram ? `17${serial}` : `${page.id}_${serial}`
    const commentOf = (
        { personId, text, at }: OldPost["comments"][number],
        place: string,
        parentId: string | null,
    ): MetaComment => {
        const own = numericId("old-comment", id, place)
        const commentId = instagram ? `18${own}` : `${serial}_${own}`
        return { id: commentId, parentId, profileId: personId, message: text, hidden: false, at, editedAt: null }
    }
    const comments = source.comments.flatMap((old, order) => {
        const comment = commentOf(old, String(order), null)
        const replies = old.replies.map((reply, below) => commentOf(reply, `${order}.${below}`, comment.id))
        return [comment, ...replies]
    })
    return {
        id,
        platform: instagram ? "instagram" : "messenger",
        pageId: page.id,
        message: source.text,
        attachments: oldPicture(source.picture),
        status: "published",
        scheduledFor: null,
        at: source.at,
        madeByApp: false,
        likes: source.likes,
        comments,
    }
}

/** The chats and posts a shop starts with, the newest post first. */
const contentOf = (
    now: Date,
    page: MetaPage,
    content: Opening["content"],
): Pick<MetaState, "conversations" | "posts"> =>
    content === "sample"
        ? {
              conversations: SEED_CHATS.map((chat, index) => conversation(now, chat, index)),
              posts: SEED_POSTS.map((source, index) => post(now, source, index)),
          }
        : {
              conversations: content.conversations
                  .filter(({ on }) => on === "facebook" || on === "instagram")
                  .map((chat) => oldConversation(page, chat)),
              posts: content.posts.map((source, index) => oldPost(page, source, index)).reverse(),
          }

/** The data a shop starts with: one Page with Instagram. No webhook field is subscribed yet, as at a new app. */
export const metaSeed = (now: Date, { shop, place, content }: Opening): MetaState => {
    const page = pageOfShop(shop, place)
    const state: MetaState = {
        pages: [page],
        ...contentOf(now, page, content),
        containers: [],
        media: [],
        uploads: [],
        leadForms: [formOfShop(shop, page)],
        leads: [],
        signInRequests: [],
        codes: [],
        tokens: [
            {
                token: READY_STATE_ENTRY,
                kind: "page",
                profileId: null,
                pageIds: [page.id],
                scopes: ALL_SCOPES,
                expiresAt: null,
                valid: true,
            },
        ],
        webhookVerified: null,
    }
    renamePage(state, place)
    return state
}
