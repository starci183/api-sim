import { posix } from "node:path"
import { SAMPLE_PICTURE } from "@modules/platform/simulation-vendor"
import { TELEGRAM_MESSAGES } from "./messages/telegram.messages"
import { badRequest } from "./telegram-answer.policy"
import { imageOf } from "./telegram-image.policy"
import type { TelegramContext } from "./telegram-method.contracts"
import type { TelegramUpload } from "./telegram-multipart.policy"
import { textParam, type TelegramParams } from "./telegram-params.policy"
import type { TelegramDocument, TelegramFile, TelegramPhoto } from "./telegram.contracts"

const FILES_KEPT = 50
/** The state is saved as one file, so the bytes in it stay few. */
const CONTENT_KEPT = 10 * 1_048_576
const CONTENT_MAX = 5 * 1_048_576
const PHOTO_MAX = 10 * 1_048_576
const SIDES_MAX = 10_000
const RATIO_MAX = 20
const NAME_OF_OLD = /^photos\/(.+)\.jpg$/
const ID_HEX = 40
const UNIQUE_HEX = 14

/** How the id of a picture begins that came with the old chats of a shop. */
export const OLD_FILE = "sim_tgf_old_"

const base64Length = (bytes: number): number => Math.ceil(bytes / 3) * 4

/** Drops the bytes of the oldest files until the rest fits; the files stay known. */
const fitted = (files: ReadonlyArray<TelegramFile>): ReadonlyArray<TelegramFile> => {
    let left = base64Length(CONTENT_KEPT)
    for (const file of files.toReversed()) {
        left -= file.content.length
        if (left < 0) file.content = ""
    }
    return files
}

/** The ending of a name with its dot, or nothing. */
const extension = (name: string): string => /\.[A-Za-z0-9]{1,8}$/.exec(name)?.[0] ?? ""

/** Keeps a file: the newest fifty, and of those the newest bytes. */
const keepFile = (context: TelegramContext, kind: TelegramFile["kind"], upload: TelegramUpload): TelegramFile => {
    const number = context.nextNumber("file", 0)
    const image = kind === "photo" ? imageOf(upload.bytes) : null
    const ending = kind === "photo" ? ".jpg" : extension(upload.name)
    const file: TelegramFile = {
        id: `sim_tgf_${context.randomHex(ID_HEX)}`,
        uniqueId: `sim_${context.randomHex(UNIQUE_HEX)}`,
        path: `${kind}s/file_${number}${ending}`,
        kind,
        name: upload.name,
        type: image?.type ?? upload.type,
        size: upload.bytes.length,
        width: image?.width ?? 0,
        height: image?.height ?? 0,
        content: upload.bytes.length > CONTENT_MAX ? "" : upload.bytes.toString("base64"),
    }
    context.state.files = fitted([...context.state.files, file].slice(-FILES_KEPT))
    return file
}

/** Keeps a picture; its size is read from its bytes, so they must be a PNG or a JPEG. */
export const keepPhoto = (context: TelegramContext, bytes: Buffer): TelegramFile => {
    const image = imageOf(bytes)
    if (image === null) throw badRequest("the photo is no PNG or JPEG")
    if (bytes.length > PHOTO_MAX) throw badRequest("a photo may have at most 10 MB")
    const { width, height } = image
    const isOutside =
        width + height > SIDES_MAX || Math.max(width, height) > RATIO_MAX * Math.max(1, Math.min(width, height))
    if (isOutside) throw badRequest("width and height of a photo may total 10000, with a ratio of at most 20")
    return keepFile(context, "photo", { name: "photo.jpg", type: image.type, bytes })
}

/** The picture that stands for one the app named by its address, and for a person's picture without one of their own. */
export const samplePhoto = (context: TelegramContext): TelegramFile =>
    keepPhoto(context, Buffer.from(SAMPLE_PICTURE.content, "base64"))

const linkedDocument = (context: TelegramContext, address: string): TelegramFile =>
    keepFile(context, "document", {
        name: posix.basename(new URL(address).pathname),
        type: "text/plain",
        // the simulator never calls an address the app names
        bytes: Buffer.from(TELEGRAM_MESSAGES.vi["seed.linkedFile"] ?? ""),
    })

/** A picture of the old chats of a shop by its id: the bot may fetch it and send it again as any other. */
export const oldPhotoOf = ({ state }: TelegramContext, id: string): TelegramPhoto | undefined =>
    id.startsWith(OLD_FILE)
        ? state.chats
              .flatMap(({ messages }) => messages)
              .flatMap(({ photo }) => photo ?? [])
              .find(({ fileId }) => fileId === id)
        : undefined

/** Where the bot loads an old picture from. */
export const oldPhotoPath = ({ fileId }: TelegramPhoto): string => `photos/${fileId}.jpg`

/** The bytes of the old picture at a path, from the pictures of the shop; null for any other path. */
export const oldPhotoBytes = async (context: TelegramContext, path: string): Promise<Buffer | null> => {
    const photo = oldPhotoOf(context, NAME_OF_OLD.exec(path)?.[1] ?? "")
    return photo === undefined ? null : await context.pictureBytes(photo.url.slice(photo.url.lastIndexOf("/") + 1))
}

/** The file a `photo` or `document` parameter names: an upload of this call, an address, or a file sent before. */
export const fileParam = (
    params: TelegramParams,
    context: TelegramContext,
    kind: TelegramFile["kind"],
): TelegramFile => {
    const text = textParam(params, kind)
    const attached = text.startsWith("attach://") ? text.slice("attach://".length) : kind
    const upload = params.files.get(attached)
    if (upload) {
        if (upload.bytes.length === 0) throw badRequest("the file is empty")
        return kind === "photo" ? keepPhoto(context, upload.bytes) : keepFile(context, "document", upload)
    }
    if (/^https?:\/\//i.test(text)) {
        if (!URL.canParse(text)) throw badRequest("wrong HTTP URL")
        return kind === "photo" ? samplePhoto(context) : linkedDocument(context, text)
    }
    if (text === "" || text.startsWith("attach://")) throw badRequest(`there is no ${kind} in the request`)
    if (oldPhotoOf(context, text)) throw badRequest(`a photo can't be resent as a ${kind}`)
    const known = context.state.files.find((file) => file.id === text)
    if (!known) throw badRequest("file not found")
    if (known.kind !== kind) throw badRequest(`a ${known.kind} can't be resent as a ${kind}`)
    return known
}

/** Where a screen loads a file from, without the token. */
const fileUrl = (context: TelegramContext, id: string): string => `${context.origin}/files/${id}`

/** A picture as a message keeps it. */
export const photoOf = (context: TelegramContext, file: TelegramFile): TelegramPhoto => ({
    fileId: file.id,
    uniqueId: file.uniqueId,
    width: file.width,
    height: file.height,
    size: file.size,
    url: fileUrl(context, file.id),
})

/** A file as a message keeps it. */
export const documentOf = (context: TelegramContext, file: TelegramFile): TelegramDocument => ({
    fileId: file.id,
    uniqueId: file.uniqueId,
    name: file.name,
    type: file.type,
    size: file.size,
    url: fileUrl(context, file.id),
})
