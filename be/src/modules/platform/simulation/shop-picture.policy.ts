import { createHash } from "node:crypto"

const PICTURE_ID_HEX = 32

/** The mime types a kept picture can have. */
export type ShopPictureType = "image/png" | "image/jpeg" | "image/webp"

/** A picture that passed every check. */
export interface ShopPicture {
    /** The mime type, read from the bytes and not from the name. */
    readonly type: ShopPictureType
    /** The bytes. */
    readonly bytes: Buffer
}

/** Why a picture is refused. */
export type ShopPictureFault = "not-a-picture" | "too-heavy" | "too-small" | "too-large"

/** A picture, or why there is none. */
export type ShopPictureRead =
    { readonly ok: true; readonly picture: ShopPicture } | { readonly ok: false; readonly fault: ShopPictureFault }

/** The largest picture kept, one megabyte. */
export const SHOP_PICTURE_MAX_BYTES = 1_048_576
/** The longest `data:` URL such a picture makes. */
export const SHOP_PICTURE_MAX_URL_LENGTH: number = Math.ceil((SHOP_PICTURE_MAX_BYTES * 4) / 3) + 64
/** The shortest side, in pixels. */
export const SHOP_PICTURE_MIN_SIDE = 16
/** The longest side, in pixels: a small file that unfolds to a huge picture would stop a browser. */
export const SHOP_PICTURE_MAX_SIDE = 4096

/** What each fault says; the limits stand in it. */
export const SHOP_PICTURE_FAULTS: Readonly<Record<ShopPictureFault, string>> = {
    "not-a-picture": "The picture must be a PNG, JPEG or WebP file, given as a data: URL.",
    "too-heavy": "The picture must be at most 1 MB.",
    "too-small": `The picture must be at least ${SHOP_PICTURE_MIN_SIDE} pixels on each side.`,
    "too-large": `The picture must be at most ${SHOP_PICTURE_MAX_SIDE} pixels on each side.`,
}

/** The id of a picture, made from its bytes: one picture is kept once, and an id never changes what it means. */
export const shopPictureId = (picture: ShopPicture): string =>
    createHash("sha256").update(picture.bytes).digest("hex").slice(0, PICTURE_ID_HEX)

/** The form of such an id; anything else names no file. */
export const SHOP_PICTURE_ID: RegExp = /^[0-9a-f]{32}$/

/** The path below which every vendor port serves the kept pictures. */
export const PICTURE_PATH = "/_pictures/"

/** The address of a kept picture on a vendor port. */
export const pictureUrl = (origin: string, id: string): string => `${origin}${PICTURE_PATH}${id}`

/** The path below which the control API serves them to the screens. */
const SCREEN_PICTURE_PATH = "/_sim/pictures/"

/** The address of a kept picture for a screen, as the old posts and messages of a file carry it; null for none. */
export const screenPicture = (id: string | null): string | null => (id === null ? null : `${SCREEN_PICTURE_PATH}${id}`)

/** The id in such an address; every other text as it is. */
export const pictureIdIn = (address: string): string => address.replace(SCREEN_PICTURE_PATH, "")

/** The headers of a picture by name. */
export interface PictureHeaders {
    readonly [name: string]: string
}

/**
 * The headers a kept picture is served with: its checked type and no other, nothing to run, and no page of its own, so
 * bytes that are also a page stay a picture. The bytes behind an id never change.
 */
export const pictureHeaders = (picture: ShopPicture): PictureHeaders => ({
    "content-type": picture.type,
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; sandbox",
    "content-disposition": "inline",
    "cache-control": "public, max-age=31536000, immutable",
})

interface Size {
    readonly width: number
    readonly height: number
}

type SizeRead = Size | null

const DATA_URL = /^data:image\/[a-z0-9.+-]{1,40};base64,([A-Za-z0-9+/]+={0,2})$/
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PNG_HEAD = 24
const WEBP_HEAD = 30

/** The size a PNG states in its first block. */
const pngSize = (bytes: Buffer): SizeRead => {
    if (bytes.length < PNG_HEAD || !bytes.subarray(0, PNG.length).equals(PNG)) return null
    if (bytes.toString("latin1", 12, 16) !== "IHDR") return null
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

const isFrameHead = (marker: number): boolean =>
    marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc

/** The size a JPEG states in its frame head, found by walking its segments. */
const jpegSize = (bytes: Buffer): SizeRead => {
    if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8) return null
    let at = 2
    while (at + 9 <= bytes.length && bytes[at] === 0xff) {
        const marker = bytes[at + 1] ?? 0
        if (isFrameHead(marker)) return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) }
        // A fill byte stands alone; every other segment before the frame states its length.
        at += marker === 0xff ? 1 : 2 + bytes.readUInt16BE(at + 2)
    }
    return null
}

/** The size a WebP states, in each of its three forms. */
const webpSize = (bytes: Buffer): SizeRead => {
    if (bytes.length < WEBP_HEAD || bytes.toString("latin1", 0, 4) !== "RIFF") return null
    if (bytes.toString("latin1", 8, 12) !== "WEBP") return null
    const form = bytes.toString("latin1", 12, 16)
    if (form === "VP8X") return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 }
    if (form === "VP8L" && bytes[20] === 0x2f) {
        const bits = bytes.readUInt32LE(21)
        return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
    }
    if (form === "VP8 " && bytes.readUIntBE(23, 3) === 0x9d012a)
        return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
    return null
}

const READERS: ReadonlyArray<readonly [ShopPictureType, (bytes: Buffer) => SizeRead]> = [
    ["image/png", pngSize],
    ["image/jpeg", jpegSize],
    ["image/webp", webpSize],
]

/** The picture these bytes are, if they are one the simulator keeps. */
export const checkedShopPicture = (bytes: Buffer): ShopPictureRead => {
    if (bytes.length > SHOP_PICTURE_MAX_BYTES) return { ok: false, fault: "too-heavy" }
    for (const [type, sizeOf] of READERS) {
        const size = sizeOf(bytes)
        if (size === null) continue
        if (Math.min(size.width, size.height) < SHOP_PICTURE_MIN_SIDE) return { ok: false, fault: "too-small" }
        if (Math.max(size.width, size.height) > SHOP_PICTURE_MAX_SIDE) return { ok: false, fault: "too-large" }
        return { ok: true, picture: { type, bytes } }
    }
    return { ok: false, fault: "not-a-picture" }
}

/** The picture of a `data:` URL: its type is what the bytes are, whatever the URL says. */
export const readShopPicture = (dataUrl: string): ShopPictureRead => {
    if (dataUrl.length > SHOP_PICTURE_MAX_URL_LENGTH) return { ok: false, fault: "too-heavy" }
    const content = DATA_URL.exec(dataUrl)?.[1]
    return content === undefined
        ? { ok: false, fault: "not-a-picture" }
        : checkedShopPicture(Buffer.from(content, "base64"))
}
