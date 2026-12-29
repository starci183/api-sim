/** The two parts of a multipart upload: the metadata text and the media. */
export interface GoogleUpload {
    /** The JSON metadata. */
    readonly metadata: string
    /** The mime type of the media. */
    readonly mediaType: string
    /** The media bytes. */
    readonly media: Buffer
}

/** One part: its content type and its bytes. */
interface Part {
    readonly type: string
    readonly body: Buffer
}

const BOUNDARY = /boundary="?([^";]+)"?/i
const BREAK = Buffer.from("\r\n\r\n")

const partOf = (chunk: Buffer): Part | null => {
    const at = chunk.indexOf(BREAK)
    if (at < 0) return null
    const head = chunk.subarray(0, at).toString("utf8")
    const raw = chunk.subarray(at + BREAK.length)
    const encoded = /content-transfer-encoding:\s*base64/i.test(head)
    return {
        type: /content-type:\s*([^\r\n;]+)/i.exec(head)?.[1]?.trim() ?? "application/octet-stream",
        body: encoded ? Buffer.from(raw.toString("ascii"), "base64") : raw,
    }
}

/** Reads a `multipart/related` body, or null when it is not two parts between its boundary. */
export const multipartUpload = (contentType: string, body: Buffer): GoogleUpload | null => {
    const boundary = BOUNDARY.exec(contentType)?.[1]
    if (!boundary) return null
    const mark = Buffer.from(`\r\n--${boundary}`)
    const whole = Buffer.concat([Buffer.from("\r\n"), body])
    const chunks: Array<Buffer> = []
    let from = whole.indexOf(mark)
    while (from >= 0) {
        const next = whole.indexOf(mark, from + mark.length)
        if (next < 0) break
        chunks.push(whole.subarray(from + mark.length + 2, next))
        from = next
    }
    const [metadata, media] = chunks.map((chunk) => partOf(chunk))
    if (!metadata || !media) return null
    return { metadata: metadata.body.toString("utf8"), mediaType: media.type, media: media.body }
}
