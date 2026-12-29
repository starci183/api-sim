import type { ZaloState } from "./zalo.contracts"

/** One uploaded picture or file, kept so the port can serve it. */
export interface ZaloUpload {
    /** The `attachment_id` of a picture or the `token` of a file. */
    readonly id: string
    /** Which upload call made it. */
    readonly kind: "image" | "file"
    /** The file name. */
    readonly name: string
    /** The mime type. */
    readonly type: string
    /** The bytes in base64. */
    readonly content: string
}

/** The state the simulator keeps: the shared shape and the uploaded bytes. */
export interface ZaloStore extends ZaloState {
    /** The newest uploads, oldest first. */
    uploads: Array<ZaloUpload>
    /** How many customers followed when this data was made; the shop's own number counts them. */
    readonly followersAtStart: number
}
