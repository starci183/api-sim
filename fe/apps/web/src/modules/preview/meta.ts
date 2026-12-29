import "server-only"
import { getTranslations } from "next-intl/server"
import { vendorPreviewHref } from "@/modules/routes"
import type { MetaChatApp, PreviewFilling, PreviewScreens, QuickAct } from "@/modules/types"

/** The screens of Meta and where each one stands. */
const SCREENS = ["messenger", "instagram", "facebook"] as const

const addressOf = (screen: (typeof SCREENS)[number]): string =>
    screen === "messenger" ? vendorPreviewHref("meta") : `${vendorPreviewHref("meta")}/${screen}`

/** The choice between the three screens, with the open one. */
const screensOf = async (current: (typeof SCREENS)[number]): Promise<PreviewScreens> => {
    const t = await getTranslations("workbench.screens.meta")
    return {
        title: t(current),
        label: t("label"),
        items: SCREENS.map((id) => ({ id, label: t(id), href: addressOf(id) })),
        current,
    }
}

/** What a customer writes with one press, in the chat app on show. */
const phrasesOf = async (app: MetaChatApp): Promise<ReadonlyArray<QuickAct>> => {
    const t = await getTranslations("workbench.quick.meta")
    return (["size", "hours"] as const).map((id) => ({
        id,
        label: t(id),
        action: "messages",
        body: { platform: app, text: t(id) },
    }))
}

/**
 * What tells one call from another at the Graph API, whose addresses hold ids: a word of the address or of the body. A message
 * with buttons or quick replies is looked for before a picture, and both before the plain answer.
 */
const TOLD_CALLS = [
    ["POST", "typing_on", "typing"],
    ["POST", "typing_off", "typing"],
    ["POST", "mark_seen", "seen"],
    ["POST", "quick_replies", "buttons"],
    ["POST", '"template"', "buttons"],
    ["POST", '"image"', "picture"],
    ["POST", "/messages", "message"],
    ["POST", "is_hidden", "hide"],
    ["POST", "/comments", "comment"],
    ["POST", "/replies", "comment"],
    ["POST", "/feed", "post"],
    ["POST", "/photos", "post"],
    ["POST", "/media_publish", "post"],
    ["POST", "/subscribed_apps", "subscribe"],
    ["GET", "first_name", "profile"],
    ["GET", "profile_pic", "profile"],
] as const

/** What the list beside the phone calls the calls of the app. */
const fillingOf = async (
    current: (typeof SCREENS)[number],
    quick: ReadonlyArray<QuickAct>,
): Promise<PreviewFilling> => {
    const t = await getTranslations("workbench.calls.meta")
    return {
        vendor: "meta",
        screens: await screensOf(current),
        quick,
        calls: [
            ...TOLD_CALLS.map(([method, holds, name]) => ({ method, path: "/", holds, label: t(name) })),
            { method: "POST", path: "/", label: t("write") },
            { method: "DELETE", path: "/", label: t("remove") },
            { method: "GET", path: "/", label: t("read") },
        ],
    }
}

/** What stands beside the Messenger chat. */
export const readMessengerPreview = async (): Promise<PreviewFilling> =>
    fillingOf("messenger", await phrasesOf("messenger"))

/** What stands beside the direct messages of Instagram. */
export const readInstagramPreview = async (): Promise<PreviewFilling> =>
    fillingOf("instagram", await phrasesOf("instagram"))

/** What stands beside the Page. */
export const readFacebookPreview = async (): Promise<PreviewFilling> => fillingOf("facebook", [])
