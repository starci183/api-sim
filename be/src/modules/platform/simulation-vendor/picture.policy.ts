/** A picture a person of the simulator sends: a real photo from the developer's disk, or the sample. */
export interface SimulationPicture {
    /** The mime type, read from the bytes and not from the name. */
    readonly type: "image/jpeg" | "image/png"
    /** The bytes in base64. */
    readonly content: string
}

/** The largest picture kept, one megabyte: it lies in the state the simulator saves. */
export const PICTURE_MAX_BYTES = 1_048_576

const DATA_URL = /^data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/
/** The longest `data:` URL such a picture makes. */
export const PICTURE_MAX_URL_LENGTH: number = Math.ceil((PICTURE_MAX_BYTES * 4) / 3) + 64
const JPEG = Buffer.from([0xff, 0xd8, 0xff])
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** A gold card on a teal wall, 320 by 240: a PNG, since the readers of pictures an app calls do not take SVG. */
export const SAMPLE_PICTURE: SimulationPicture = {
    type: "image/png",
    content:
        "iVBORw0KGgoAAAANSUhEUgAAAUAAAADwCAMAAABG801ZAAAABlBMVEUAgID/yDxrDKpKAAAA60lEQVR42u3QAQ0AAAgDoNu/tCncdEIEEgAAAAAAAAAAAAAAAAAAAAAAAHiqlhMoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKBAgQIFChQoUKDAa4EAAAAAAAAAAAAAAAAAAAAAAAAwpAHqWEsB6ADvCwAAAABJRU5ErkJggg==",
}

/** A picture, or null when there is none to read. */
export type PictureRead = SimulationPicture | null

/** The picture of a `data:` URL; null when it is not a JPEG or PNG of at most one megabyte. */
export const readPicture = (dataUrl: string): PictureRead => {
    if (dataUrl.length > PICTURE_MAX_URL_LENGTH) return null
    const content = DATA_URL.exec(dataUrl)?.[1]
    if (content === undefined) return null
    const bytes = Buffer.from(content, "base64")
    if (bytes.length > PICTURE_MAX_BYTES) return null
    if (bytes.subarray(0, JPEG.length).equals(JPEG)) return { type: "image/jpeg", content }
    return bytes.subarray(0, PNG.length).equals(PNG) ? { type: "image/png", content } : null
}
