import type { SimulationContext } from "@modules/platform/simulation-vendor"
import { badParameter, graphError } from "./errors.policy"
import { MetaErrorCode } from "./errors/meta.error"
import type { GraphCall, GraphNode } from "./graph.contracts"
import { readEdge, readNode } from "./graph.policy"
import { numericId } from "./ids.policy"
import { mediaUrl } from "./media.policy"
import type { MetaContainer, MetaPage, MetaPost, MetaState } from "./meta.contracts"
import { postNode } from "./posts.policy"
import { requiredText, textOf } from "./request.policy"
import { requirePage } from "./tokens.policy"

/** How long a video container stays `IN_PROGRESS`; invented. */
export const VIDEO_PROCESSING_MS = 30_000

const mediaOf = (state: MetaState, page: MetaPage): Array<MetaPost> =>
    state.posts.filter((post) => post.pageId === page.id && post.platform === "instagram")

/** `GET /{ig}`: the Instagram account of a Page. */
export const readAccount = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "instagram_basic")
    const media = () => ({ nodes: mediaOf(call.context.state, page).map((post) => postNode(call, post)) })
    const { logo = null, description = "" } = call.context.place ?? {}
    const node: GraphNode = {
        id: page.instagramId,
        fields: {
            id: page.instagramId,
            username: page.instagramUsername,
            name: page.name,
            followers_count: page.followers,
            media_count: mediaOf(call.context.state, page).length,
            biography: description === "" ? undefined : description,
            profile_picture_url: logo === null ? mediaUrl(call.context, "avatar-teal") : call.context.pictureUrl(logo),
        },
        edges: { media },
        defaults: [],
    }
    return readNode(call, node)
}

/** `GET /{ig}/media`: the published media, newest first. */
export const listMedia = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "instagram_basic")
    return readEdge(call, { nodes: mediaOf(call.context.state, page).map((post) => postNode(call, post)) })
}

const finishLater = (context: SimulationContext<MetaState>, id: string): void => {
    context.after(VIDEO_PROCESSING_MS, (later) => {
        const found = later.state.containers.find((one) => one.id === id)
        if (found?.status === "IN_PROGRESS") found.status = "FINISHED"
    })
}

/** `POST /{ig}/media`: a container for a photo, a video or a carousel of containers. */
export const createContainer = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "instagram_content_publish")
    const { context, params } = call
    const video = textOf(params, "video_url") !== null
    const children = (textOf(params, "children") ?? JSON.stringify(params.children ?? "")).replaceAll(/[[\]" ]/g, "")
    const carousel = textOf(params, "media_type") === "CAROUSEL"
    if (!video && !carousel && !textOf(params, "image_url")) throw badParameter("Give image_url or video_url.")
    const attachments = carousel
        ? children.split(",").flatMap((id) => context.state.containers.find((one) => one.id === id)?.attachments ?? [])
        : [{ type: video ? ("video" as const) : ("image" as const), url: mediaUrl(context, context.randomHex(16)) }]
    if (attachments.length === 0) throw badParameter("children names no container.")
    const container: MetaContainer = {
        id: `17${numericId("container", page.id, String(context.nextNumber("container", 1000)))}`,
        pageId: page.id,
        caption: textOf(params, "caption") ?? "",
        attachments,
        status: video ? "IN_PROGRESS" : "FINISHED",
    }
    context.state.containers = [...context.state.containers, container].slice(-100)
    if (video) finishLater(context, container.id)
    return { id: container.id }
}

/** `GET /{container}?fields=status_code`. */
export const readContainer = (call: GraphCall, page: MetaPage, container: MetaContainer): object => {
    requirePage(call, page, "instagram_content_publish")
    return readNode(call, {
        id: container.id,
        fields: { id: container.id, status_code: container.status, status: container.status },
        defaults: [],
    })
}

/** `POST /{ig}/media_publish`: a finished container becomes a media, once. */
export const publishContainer = (call: GraphCall, page: MetaPage): object => {
    requirePage(call, page, "instagram_content_publish")
    const { context } = call
    const id = requiredText(call.params, "creation_id")
    const container = context.state.containers.find((one) => one.id === id && one.pageId === page.id)
    if (!container) throw badParameter("creation_id names no container.")
    if (container.status !== "FINISHED") throw graphError(MetaErrorCode.MediaNotReady)
    container.status = "PUBLISHED"
    const post: MetaPost = {
        id: `17${numericId("media", container.id)}`,
        platform: "instagram",
        pageId: page.id,
        message: container.caption,
        attachments: container.attachments,
        status: "published",
        scheduledFor: null,
        at: context.now().toISOString(),
        madeByApp: true,
        likes: 0,
        comments: [],
    }
    context.state.posts.unshift(post)
    return { id: post.id }
}
