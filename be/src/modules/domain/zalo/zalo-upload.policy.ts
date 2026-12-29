import type { SimulationContext, SimulationResponse, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { ZaloStore, ZaloUpload } from "./zalo-store.contracts"
import { zaloError, zaloOk } from "./zalo-answer.policy"
import { formFile } from "./zalo-form.policy"
import { zaloRoute } from "./zalo-route.policy"
import { ZALO_STICKERS } from "./zalo.templates"

const ID_HEX = 32
const KEPT = 50
// the documented limits: 1 MB for a picture, 5 MB for a file
const LIMITS = { image: 1_048_576, file: 5_242_880 }
const TYPES: Readonly<Record<ZaloUpload["kind"], RegExp>> = {
    image: /^image\/(jpeg|png)$/,
    file: /^(application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)|text\/plain)$/,
}

/** Keeps the bytes of an upload, the newest fifty only. */
export const keepUpload = (context: SimulationContext<ZaloStore>, upload: Omit<ZaloUpload, "id">): ZaloUpload => {
    const kept: ZaloUpload = { ...upload, id: context.randomHex(ID_HEX) }
    context.state.uploads = [...context.state.uploads, kept].slice(-KEPT)
    return kept
}

/** The address of an upload or a sticker at the vendor port. */
export const fileUrl = (context: SimulationContext<ZaloStore>, id: string): string => `${context.origin}/files/${id}`

const upload = (kind: ZaloUpload["kind"]) =>
    zaloRoute("POST", `/v2.0/oa/upload/${kind}`, (request, context) => {
        const file = formFile(request)
        if (!file || !TYPES[kind].test(file.type)) return zaloError(-201, "file is invalid!")
        if (file.bytes.length > LIMITS[kind]) return zaloError(-210, "Parameter exceeds allowable limit")
        const content = file.bytes.toString("base64")
        const kept = keepUpload(context, { kind, name: file.name, type: file.type, content })
        return zaloOk(kind === "image" ? { attachment_id: kept.id } : { token: kept.id })
    })

/** A plain drawing in place of a sticker. */
const sticker = (label: string): SimulationResponse => ({
    status: 200,
    headers: { "content-type": "image/svg+xml" },
    body: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><circle cx="60" cy="60" r="56" fill="gold"/><text x="60" y="66" text-anchor="middle" font-size="16">${label}</text></svg>`,
})

const served: SimulationRoute<ZaloStore> = {
    method: "GET",
    pattern: "/files/:fileId",
    access: "open",
    handle: (request, context) => {
        const id = request.params.fileId ?? ""
        if (ZALO_STICKERS.includes(id)) return sticker(id.replace("sticker-", ""))
        const found = context.state.uploads.find((candidate) => candidate.id === id)
        if (!found) return { status: 404 }
        const headers = { "content-type": found.type, "x-content-type-options": "nosniff" }
        return { status: 200, headers, body: Buffer.from(found.content, "base64") }
    },
}

/** The uploads and the files the port serves. */
export const ZALO_UPLOAD_ROUTES: ReadonlyArray<SimulationRoute<ZaloStore>> = [upload("image"), upload("file"), served]
