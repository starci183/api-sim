import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { GoogleFile, GoogleState } from "./google.contracts"
import { googleEmpty, googleError, googleNotFound, googleOk } from "./google-answer.policy"
import { jsonBody, jsonText } from "./google-body.policy"
import { addFile, fileResource, reaches, removeFile, touchFile } from "./google-file.policy"
import { multipartUpload } from "./google-multipart.policy"
import { driveQuery } from "./google-query.policy"
import { googleRoute, type GoogleCaller } from "./google-route.policy"
import { csvOf } from "./google-a1.policy"
import { googleFileSchema, type GoogleFileBody } from "./google.schema"
import { GOOGLE_APPS_PREFIX, GOOGLE_SCOPES, GOOGLE_SHEET_TYPE } from "./google.templates"

const PAGE_DEFAULT = 100
const PAGE_MAX = 1000
const QUOTA_BYTES = 16_106_127_360
const FILE = "/drive/v3/files/:fileId"

/** The caller's files that a call accepting these scopes reaches. */
const visible = (
    context: SimulationContext<GoogleState>,
    caller: GoogleCaller,
    accepted: ReadonlyArray<string>,
): Array<GoogleFile> =>
    context.state.files.filter((file) => file.profileId === caller.profile.id && reaches(caller.scopes, accepted, file))

/** The work of a call on one file the caller reaches. */
type FileWork = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
    file: GoogleFile,
    caller: GoogleCaller,
) => SimulationResponse

const on = (
    method: SimulationRoute<GoogleState>["method"],
    pattern: string,
    scopes: ReadonlyArray<string>,
    work: FileWork,
): SimulationRoute<GoogleState> =>
    googleRoute(method, pattern, scopes, (request, context, caller) => {
        const file = visible(context, caller, scopes).find((candidate) => candidate.id === request.params.fileId)
        return file
            ? work(request, context, file, caller)
            : googleError(404, "notFound", `File not found: ${request.params.fileId ?? ""}.`)
    })

const about = (request: SimulationRequest, context: SimulationContext<GoogleState>, caller: GoogleCaller) => {
    if (!request.query.get("fields"))
        return googleError(400, "required", "The 'fields' parameter is required for this method.")
    const used = context.state.files
        .filter((file) => file.profileId === caller.profile.id && file.content !== null)
        .reduce((total, file) => total + Buffer.from(file.content ?? "", "base64").length, 0)
    return googleOk({
        kind: "drive#about",
        user: { kind: "drive#user", displayName: caller.profile.name, emailAddress: caller.profile.email, me: true },
        storageQuota: { limit: String(QUOTA_BYTES), usage: String(used) },
    })
}

const ordered = (files: Array<GoogleFile>, orderBy: string | null): Array<GoogleFile> => {
    const [key, direction] = (orderBy ?? "").split(",")[0]?.split(" ") ?? []
    const read: Readonly<Record<string, (file: GoogleFile) => string>> = {
        name: (file) => file.name,
        modifiedTime: (file) => file.modified,
        createdTime: (file) => file.created,
    }
    const value = read[key ?? ""]
    if (!value) return files
    const sign = direction === "desc" ? -1 : 1
    return files.toSorted((one, two) => sign * value(one).localeCompare(value(two)))
}

const list = (request: SimulationRequest, context: SimulationContext<GoogleState>, caller: GoogleCaller) => {
    const { query } = request
    const match = driveQuery(query.get("q") ?? "")
    if (!match) return googleError(400, "invalid", "Invalid Value")
    const size = Number(query.get("pageSize") ?? PAGE_DEFAULT)
    const offset = Number(query.get("pageToken") ?? 0)
    if (!Number.isInteger(size) || size < 1 || !Number.isInteger(offset) || offset < 0)
        return googleError(400, "invalid", "Invalid Value")
    const found = ordered(
        visible(context, caller, GOOGLE_SCOPES.driveRead).filter((file) => match(file)),
        query.get("orderBy"),
    )
    const next = offset + Math.min(size, PAGE_MAX)
    // guess: with `fields` every field is answered, whichever was named
    const shown = (file: GoogleFile) =>
        query.has("fields")
            ? fileResource(file)
            : { kind: "drive#file", id: file.id, name: file.name, mimeType: file.mimeType }
    return googleOk({
        kind: "drive#fileList",
        incompleteSearch: false,
        files: found.slice(offset, next).map((file) => shown(file)),
        ...(next < found.length ? { nextPageToken: String(next) } : {}),
    })
}

/** The bytes of an upload and their mime type. */
interface Media {
    readonly type: string
    readonly bytes: Buffer
}

/** The folder a call names: `root` is the top of the Drive. */
const folderOf = (name: string): string | null => (name === "root" ? null : name)

/** Whether the caller may put a file in this folder of theirs; the top always is there. */
const holds = (context: SimulationContext<GoogleState>, caller: GoogleCaller, folderId: string | null): boolean =>
    folderId === null || visible(context, caller, GOOGLE_SCOPES.driveWrite).some((file) => file.id === folderId)

const noFolder = (name: string): SimulationResponse => googleError(404, "notFound", `File not found: ${name}.`)

/** A file from its metadata and, for an upload, its bytes. */
const create = (
    context: SimulationContext<GoogleState>,
    caller: GoogleCaller,
    body: GoogleFileBody,
    media: Media | null,
): SimulationResponse => {
    const named = body.parents?.[0]
    const parentId = named === undefined ? null : folderOf(named)
    if (!holds(context, caller, parentId)) return noFolder(named ?? "")
    const mimeType = body.mimeType ?? media?.type ?? "application/octet-stream"
    const content = mimeType.startsWith(GOOGLE_APPS_PREFIX) ? null : (media?.bytes ?? Buffer.alloc(0))
    const { file } = addFile(
        context,
        { profileId: caller.profile.id, name: body.name ?? "Untitled", mimeType, parentId, content },
        "app",
    )
    return googleOk(fileResource(file))
}

const badUpload = (): SimulationResponse => googleError(400, "badContent", "Unsupported or malformed upload.")

const upload = (request: SimulationRequest, context: SimulationContext<GoogleState>, caller: GoogleCaller) => {
    const type = request.headers["content-type"] ?? "application/octet-stream"
    const uploadType = request.query.get("uploadType")
    if (uploadType === "media") return create(context, caller, {}, { type, bytes: request.rawBody })
    // guess: resumable uploads are not simulated
    const parts = uploadType === "multipart" ? multipartUpload(type, request.rawBody) : null
    const body = parts ? jsonText(parts.metadata, googleFileSchema) : null
    if (!parts || !body) return badUpload()
    return create(context, caller, body, { type: parts.mediaType, bytes: parts.media })
}

const apply = (context: SimulationContext<GoogleState>, file: GoogleFile, body: GoogleFileBody) => {
    file.name = body.name ?? file.name
    file.trashed = body.trashed ?? file.trashed
    touchFile(context, file, "app")
    return googleOk(fileResource(file))
}

const patch = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
    file: GoogleFile,
    caller: GoogleCaller,
): SimulationResponse => {
    const body = jsonBody(request, googleFileSchema)
    if (!body) return googleError(400, "invalid", "Invalid Value")
    const added = request.query.get("addParents")
    if (added !== null) {
        if (!holds(context, caller, folderOf(added))) return noFolder(added)
        file.parentId = folderOf(added)
    } else if (request.query.get("removeParents") === file.parentId) file.parentId = null
    return apply(context, file, body)
}

const replace: FileWork = (request, context, file) => {
    const type = request.headers["content-type"] ?? ""
    const uploadType = request.query.get("uploadType")
    const parts = uploadType === "multipart" ? multipartUpload(type, request.rawBody) : null
    const body = parts ? jsonText(parts.metadata, googleFileSchema) : {}
    const media = uploadType === "media" ? request.rawBody : parts?.media
    if (!media || !body || file.content === null) return badUpload()
    file.content = media.toString("base64")
    return apply(context, file, body)
}

const get = (request: SimulationRequest, file: GoogleFile): SimulationResponse => {
    if (request.query.get("alt") !== "media") return googleOk(fileResource(file))
    if (file.content === null)
        return googleError(
            403,
            "fileNotDownloadable",
            "Only files with binary content can be downloaded. Use Export with Docs Editors files.",
        )
    return { status: 200, headers: { "content-type": file.mimeType }, body: Buffer.from(file.content, "base64") }
}

const content = (request: SimulationRequest, context: SimulationContext<GoogleState>, caller: GoogleCaller) => {
    const file = visible(context, caller, GOOGLE_SCOPES.driveRead).find(
        (candidate) => candidate.id === request.params.fileId,
    )
    if (!file) return googleNotFound()
    // a metadata scope reads the file's fields but never its bytes
    const reads = request.query.get("alt") !== "media" || reaches(caller.scopes, GOOGLE_SCOPES.driveContent, file)
    return reads ? get(request, file) : googleError(403, "insufficientFilePermissions", "Insufficient permissions")
}

const exported: FileWork = (request, context, file) => {
    if (!file.mimeType.startsWith(GOOGLE_APPS_PREFIX))
        return googleError(403, "fileNotExportable", "Export only supports Docs Editors files.")
    const type = request.query.get("mimeType") ?? ""
    const tab = context.state.spreadsheets.find((sheet) => sheet.id === file.id)?.tabs[0]
    // guess: only the text exports of a spreadsheet are simulated
    if (file.mimeType !== GOOGLE_SHEET_TYPE || (type !== "text/csv" && type !== "text/tab-separated-values"))
        return googleError(400, "badRequest", "The requested conversion is not supported.")
    const body = csvOf(tab?.rows ?? [], type === "text/csv" ? "," : "\t")
    return { status: 200, headers: { "content-type": type }, body }
}

/** The Drive files API of `www.googleapis.com`. */
export const GOOGLE_DRIVE_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    googleRoute("GET", "/drive/v3/about", GOOGLE_SCOPES.driveRead, about),
    googleRoute("GET", "/drive/v3/files", GOOGLE_SCOPES.driveRead, list),
    googleRoute("POST", "/drive/v3/files", GOOGLE_SCOPES.driveWrite, (request, context, caller) => {
        const body = jsonBody(request, googleFileSchema)
        return body ? create(context, caller, body, null) : googleError(400, "invalid", "Invalid Value")
    }),
    googleRoute("POST", "/upload/drive/v3/files", GOOGLE_SCOPES.driveWrite, upload),
    on("PATCH", "/upload/drive/v3/files/:fileId", GOOGLE_SCOPES.driveWrite, replace),
    on("GET", `${FILE}/export`, GOOGLE_SCOPES.driveContent, exported),
    googleRoute("GET", FILE, GOOGLE_SCOPES.driveRead, content),
    on("PATCH", FILE, GOOGLE_SCOPES.driveWrite, patch),
    on("DELETE", FILE, GOOGLE_SCOPES.driveWrite, (_, context, file) => {
        removeFile(context, file)
        return googleEmpty()
    }),
]
