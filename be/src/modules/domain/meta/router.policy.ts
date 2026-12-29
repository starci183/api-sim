import { changeComment, commentNode, commentsOf, findComment } from "./comments.policy"
import { missingObject, graphError } from "./errors.policy"
import { MetaErrorCode } from "./errors/meta.error"
import type { GraphCall } from "./graph.contracts"
import { readNode } from "./graph.policy"
import { createContainer, listMedia, publishContainer, readAccount, readContainer } from "./instagram.policy"
import { listForms, readForm, readLead } from "./leads.policy"
import { conversationNode, listConversations, messagingScope, readPerson, sendMessage } from "./messages.policy"
import type { MetaPage, MetaPost } from "./meta.contracts"
import { listAccounts, pageNode, readMe, subscribedApps } from "./pages.policy"
import { changePost, listPosts, postNode, publishFeed, publishPhoto, publishVideo } from "./posts.policy"
import { requirePage } from "./tokens.policy"

/** A handler of an edge of a Page, keyed by `METHOD edge`. */
type PageHandler = (call: GraphCall, page: MetaPage) => object | Promise<object>

const PAGE_EDGES: Readonly<Record<string, PageHandler>> = {
    "POST messages": sendMessage,
    "GET conversations": listConversations,
    "GET feed": (call, page) => listPosts(call, page, "published"),
    "GET published_posts": (call, page) => listPosts(call, page, "published"),
    "GET scheduled_posts": (call, page) => listPosts(call, page, "scheduled"),
    "POST feed": publishFeed,
    "POST photos": publishPhoto,
    "POST videos": publishVideo,
    "GET leadgen_forms": listForms,
    "GET subscribed_apps": subscribedApps,
    "POST subscribed_apps": subscribedApps,
    "DELETE subscribed_apps": subscribedApps,
}

const INSTAGRAM_EDGES: Readonly<Record<string, PageHandler>> = {
    "GET media": listMedia,
    "POST media": createContainer,
    "POST media_publish": publishContainer,
}

const unsupported = (call: GraphCall): never => {
    throw missingObject(call.segments.join("/"))
}

const postOf = (call: GraphCall, post: MetaPost, edge: string | undefined): object => {
    const page = call.context.state.pages.find((one) => one.id === post.pageId)
    if (!page) return unsupported(call)
    if (edge === "comments") return commentsOf(call, page, post, null)
    if (edge !== undefined) return unsupported(call)
    if (call.method !== "GET") return changePost(call, page, post)
    requirePage(call, page, post.platform === "instagram" ? "instagram_basic" : "pages_read_engagement")
    return readNode(call, postNode(call, post))
}

const commentRoute = (call: GraphCall, id: string, edge: string | undefined): object | null => {
    const place = findComment(call.context.state, id)
    if (!place) return null
    const { page, post, comment } = place
    if (edge === "comments" || edge === "replies") return commentsOf(call, page, post, comment)
    if (edge !== undefined) return unsupported(call)
    if (call.method !== "GET") return changeComment(call, place)
    requirePage(call, page, post.platform === "instagram" ? "instagram_manage_comments" : "pages_read_engagement")
    return readNode(call, commentNode(call, place))
}

/** Forms, leads, containers, conversations and people: the objects only read. */
const readOnly = (call: GraphCall, id: string, edge: string | undefined): object => {
    const { state } = call.context
    if (call.method !== "GET") return unsupported(call)
    const form = state.leadForms.find((one) => one.id === id)
    if (form && (edge === undefined || edge === "leads")) return readForm(call, form, edge)
    if (edge !== undefined) return unsupported(call)
    const lead = state.leads.find((one) => one.id === id)
    if (lead) return readLead(call, lead)
    const container = state.containers.find((one) => one.id === id)
    const owner = state.pages.find((one) => one.id === container?.pageId)
    if (container && owner) return readContainer(call, owner, container)
    const conversation = state.conversations.find((one) => one.id === id)
    const page = state.pages.find((one) => one.id === conversation?.pageId)
    if (conversation && page) {
        requirePage(call, page, messagingScope(conversation.platform))
        return readNode(call, conversationNode(call, conversation))
    }
    const person = state.conversations.find((one) => one.scopedId === id && call.token.pageIds.includes(one.pageId))
    return person ? readPerson(call, person) : unsupported(call)
}

const pageRoute = (call: GraphCall, page: MetaPage, edge: string | undefined): object | Promise<object> => {
    if (edge === undefined) {
        if (call.method !== "GET") return unsupported(call)
        if (!call.token.pageIds.includes(page.id)) throw graphError(MetaErrorCode.Permission, "Not your Page.")
        return readNode(call, pageNode(call, page))
    }
    const handler = PAGE_EDGES[`${call.method} ${edge}`]
    return handler ? handler(call, page) : unsupported(call)
}

/** Answers one Graph call by the object its path names. */
export const routeGraph = (call: GraphCall): object | Promise<object> => {
    const [first = "", edge, ...rest] = call.segments
    const { state } = call.context
    if (rest.length > 0 || first === "") return unsupported(call)
    if (first === "me" && edge === undefined) return readMe(call)
    if (first === "me" && edge === "accounts") return listAccounts(call)
    const id = first === "me" && call.token.kind === "page" ? (call.token.pageIds[0] ?? "") : first
    const page = state.pages.find((one) => one.id === id)
    if (page) return pageRoute(call, page, edge)
    const account = state.pages.find((one) => one.instagramId === id)
    if (account) {
        if (edge === undefined && call.method === "GET") return readAccount(call, account)
        const handler = INSTAGRAM_EDGES[`${call.method} ${edge ?? ""}`]
        return handler ? handler(call, account) : unsupported(call)
    }
    const post = state.posts.find((one) => one.id === id)
    if (post) return postOf(call, post, edge)
    return commentRoute(call, id, edge) ?? readOnly(call, id, edge)
}
