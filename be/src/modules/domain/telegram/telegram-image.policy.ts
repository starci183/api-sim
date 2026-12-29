/** What the first bytes of a picture say. */
export interface TelegramImage {
    /** The mime type. */
    readonly type: "image/png" | "image/jpeg"
    /** In pixels. */
    readonly width: number
    /** In pixels. */
    readonly height: number
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PNG_HEAD = 24
const JPEG = Buffer.from([0xff, 0xd8, 0xff])
const MARKER = 0xff
const FRAME_HEAD = 9
/** The markers that open a frame, and with it the size: C0 to CF without the tables C4, C8 and CC. */
const isFrame = (marker: number): boolean => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)

/** The place of the frame of a JPEG, or -1. */
const frameAt = (bytes: Buffer): number => {
    let at = 2
    while (at + FRAME_HEAD <= bytes.length && bytes.readUInt8(at) === MARKER) {
        if (isFrame(bytes.readUInt8(at + 1))) return at
        at += 2 + bytes.readUInt16BE(at + 2)
    }
    return -1
}

/** The type and size of a PNG or JPEG, read from its own bytes; null for anything else. */
export const imageOf = (bytes: Buffer): TelegramImage | null => {
    if (bytes.length >= PNG_HEAD && bytes.subarray(0, PNG.length).equals(PNG))
        return { type: "image/png", width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
    if (!bytes.subarray(0, JPEG.length).equals(JPEG)) return null
    const at = frameAt(bytes)
    return at < 0 ? null : { type: "image/jpeg", width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) }
}
