import type { SimulationRequest } from "@modules/platform/simulation-vendor"

/** The file of a multipart form. */
export interface ZaloFormFile {
    /** The name it was sent with. */
    readonly name: string
    /** Its mime type. */
    readonly type: string
    /** Its bytes. */
    readonly bytes: Buffer
}

const BOUNDARY = /boundary="?([^";]+)/

/** The `file` part of a `multipart/form-data` body, or null when the body holds none. */
export const formFile = ({ headers, rawBody }: SimulationRequest): ZaloFormFile | null => {
    const boundary = BOUNDARY.exec(headers["content-type"] ?? "")?.[1]
    if (!boundary) return null
    // latin1 keeps one character for one byte, so the media survives the split
    for (const part of rawBody.toString("latin1").split(`--${boundary}`)) {
        const end = part.indexOf("\r\n\r\n")
        const head = part.slice(0, Math.max(end, 0))
        if (!head.includes('name="file"')) continue
        const name = /filename="([^"]*)"/.exec(head)?.[1] ?? "file"
        const type = /content-type: *([^\r\n;]+)/i.exec(head)?.[1] ?? "application/octet-stream"
        // the line break before the next boundary belongs to the boundary
        const bytes = Buffer.from(part.slice(end + 4, -2), "latin1")
        return { name: Buffer.from(name, "latin1").toString("utf8"), type, bytes }
    }
    return null
}
