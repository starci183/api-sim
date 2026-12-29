/** One file of a multipart form. */
export interface TelegramUpload {
    /** The name it was sent with. */
    readonly name: string
    /** Its mime type. */
    readonly type: string
    /** Its bytes. */
    readonly bytes: Buffer
}

/** One part of a multipart form: a file, or a plain field. */
export interface TelegramPart {
    /** The field name. */
    readonly field: string
    /** The bytes and, for a file, its name and type. */
    readonly upload: TelegramUpload
    /** True for a file. */
    readonly isFile: boolean
}

const BOUNDARY = /boundary="?([^";]+)/

const utf8 = (latin1: string): string => Buffer.from(latin1, "latin1").toString("utf8")

/** The parts of a `multipart/form-data` body, in their order; none when the type names no boundary. */
export const multipartParts = (contentType: string, rawBody: Buffer): ReadonlyArray<TelegramPart> => {
    const boundary = BOUNDARY.exec(contentType)?.[1]
    if (!boundary) return []
    // latin1 keeps one character for one byte, so the bytes of a file survive the split
    return rawBody
        .toString("latin1")
        .split(`--${boundary}`)
        .flatMap((part) => {
            const end = part.indexOf("\r\n\r\n")
            const head = part.slice(0, Math.max(end, 0))
            const field = /[; ]name="?([^";\r\n]*)/i.exec(head)?.[1]
            if (!field) return []
            const name = /filename="?([^"\r\n]*)/i.exec(head)?.[1]
            const type = /content-type: *([^\r\n;]+)/i.exec(head)?.[1] ?? "application/octet-stream"
            // the line break before the next boundary belongs to the boundary
            const bytes = Buffer.from(part.slice(end + 4, -2), "latin1")
            return [{ field: utf8(field), isFile: name !== undefined, upload: { name: utf8(name ?? ""), type, bytes } }]
        })
}
