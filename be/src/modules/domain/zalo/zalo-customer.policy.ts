import { ZaloErrorCode } from "./errors/zalo.error"
import { readPicture, SAMPLE_PICTURE, type SimulationContext } from "@modules/platform/simulation-vendor"
import type { ZaloStore } from "./zalo-store.contracts"
import type { ZaloConversation } from "./zalo.contracts"
import { conversationOf, type ZaloDraft } from "./zalo-chat.policy"
import { zaloRefused } from "./zalo-input.policy"
import type { ZaloMessageBody } from "./zalo.schema"
import { ZALO_STICKERS } from "./zalo.templates"
import { fileUrl, keepUpload } from "./zalo-upload.policy"
import { ZALO_MESSAGES } from "./messages/zalo.messages"

// an invented place
const PLACE = { latitude: 10.762, longitude: 106.66 }
const words = (key: string): string => ZALO_MESSAGES.vi[key] ?? ""

/** The chat of a person there is, opened the first time. */
export const knownChat = (context: SimulationContext<ZaloStore>, profileId: string): ZaloConversation => {
    if (!context.profiles.some((profile) => profile.id === profileId))
        throw zaloRefused("There is no such profile.", ZaloErrorCode.ProfileMissing)
    return conversationOf(context, profileId)
}

/** The picture the person chose, or the sample one. */
const picture = (context: SimulationContext<ZaloStore>, chosen: string | undefined) => {
    const read = chosen === undefined ? SAMPLE_PICTURE : readPicture(chosen)
    if (read === null)
        throw zaloRefused("A picture is a JPEG or PNG of at most 1 MB, as a data URL.", ZaloErrorCode.PictureRefused)
    const name = read.type === "image/jpeg" ? "anh.jpg" : "anh.png"
    return { url: fileUrl(context, keepUpload(context, { kind: "image", name, ...read }).id), fileName: null }
}

/** A made-up file, since the screen sends no bytes. */
const textFile = (context: SimulationContext<ZaloStore>) => {
    const name = words("seed.customerFile")
    const content = Buffer.from(words("seed.customerFileText")).toString("base64")
    const kept = keepUpload(context, { kind: "file", name, type: "text/plain; charset=utf-8", content })
    return { url: fileUrl(context, kept.id), fileName: name }
}

/** What the customer's message of this kind holds. */
export const customerDraft = (context: SimulationContext<ZaloStore>, body: ZaloMessageBody): ZaloDraft => {
    const kind = body.kind ?? "text"
    const empty: ZaloDraft = { from: "customer", kind, text: null, url: null, fileName: null, location: null }
    if (kind === "location") return { ...empty, location: PLACE }
    if (kind === "image") return { ...empty, text: body.text ?? null, ...picture(context, body.picture) }
    if (kind === "file") return { ...empty, text: body.text ?? null, ...textFile(context) }
    if (kind === "sticker") {
        const id = body.text ?? ZALO_STICKERS[0] ?? ""
        if (!ZALO_STICKERS.includes(id))
            throw zaloRefused(`A sticker is one of: ${ZALO_STICKERS.join(", ")}.`, ZaloErrorCode.StickerUnknown)
        return { ...empty, url: fileUrl(context, id) }
    }
    if (!body.text?.trim()) throw zaloRefused("A text message needs a text.", ZaloErrorCode.TextMissing)
    return { ...empty, text: body.text }
}
