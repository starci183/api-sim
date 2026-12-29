import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleActor, GoogleFile, GoogleState } from "./google.contracts"
import { notify } from "./google-notice.policy"
import { GOOGLE_FILE_SCOPE, GOOGLE_SHEET_TYPE } from "./google.templates"

const ID_HEX = 30
// the state keeps no creator, so the opaque id carries it: `drive.file` reaches only these
const APP_PREFIX = "1A"
const PERSON_PREFIX = "1P"
const FIRST_TAB = "Sheet1"

/** What a new file is made from. */
export interface GoogleFileDraft {
    /** Whose Drive. */
    readonly profileId: string
    /** The name. */
    readonly name: string
    /** The mime type. */
    readonly mimeType: string
    /** The folder, or null at the root. */
    readonly parentId: string | null
    /** The bytes, or null for a folder and a spreadsheet. */
    readonly content: Buffer | null
}

/** A new file and the notices its arrival queued. */
export interface GoogleAdded {
    /** The file. */
    readonly file: GoogleFile
    /** The queued notices. */
    readonly deliveryIds: Array<string>
}

/**
 * Whether a call reaches this file. Only a scope the call itself accepts counts: a `spreadsheets` scope opens no Drive
 * file, and a read scope beside `drive.file` lets nobody write the files the app did not make.
 */
export const reaches = (
    scopes: ReadonlyArray<string>,
    accepted: ReadonlyArray<string>,
    file: Pick<GoogleFile, "id">,
): boolean =>
    scopes.some((scope) => accepted.includes(scope) && (scope !== GOOGLE_FILE_SCOPE || file.id.startsWith(APP_PREFIX)))

/** Records a change of a file and tells the watchers of the person's changes. */
export const recordChange = (
    context: SimulationContext<GoogleState>,
    file: Pick<GoogleFile, "id" | "profileId">,
    removed = false,
): Array<string> => {
    context.state.changes.push({
        profileId: file.profileId,
        fileId: file.id,
        at: context.now().toISOString(),
        removed,
    })
    return notify(context, `changes:${file.profileId}`)
}

/** Marks a file changed. */
export const touchFile = (
    context: SimulationContext<GoogleState>,
    file: GoogleFile,
    actor: GoogleActor,
): Array<string> => {
    file.modified = context.now().toISOString()
    file.lastActor = actor
    return recordChange(context, file)
}

/** Adds a file; a spreadsheet gets one empty tab. */
export const addFile = (
    context: SimulationContext<GoogleState>,
    draft: GoogleFileDraft,
    actor: GoogleActor,
): GoogleAdded => {
    const now = context.now().toISOString()
    const file: GoogleFile = {
        ...draft,
        id: `${actor === "app" ? APP_PREFIX : PERSON_PREFIX}${context.randomHex(ID_HEX)}`,
        content: draft.content === null ? null : draft.content.toString("base64"),
        created: now,
        modified: now,
        trashed: false,
        lastActor: actor,
    }
    context.state.files.push(file)
    if (file.mimeType === GOOGLE_SHEET_TYPE)
        context.state.spreadsheets.push({ id: file.id, tabs: [{ title: FIRST_TAB, rows: [], appRows: [] }] })
    return { file, deliveryIds: recordChange(context, file) }
}

/** The file and, below a folder, everything its owner has in it, the deepest first; a loop of folders ends. */
const treeOf = (files: ReadonlyArray<GoogleFile>, top: GoogleFile): ReadonlyArray<GoogleFile> => {
    const found = [top]
    for (const folder of found)
        found.push(
            ...files.filter(
                (file) => file.parentId === folder.id && file.profileId === top.profileId && !found.includes(file),
            ),
        )
    return found.toReversed()
}

/** Removes a file for good, with its cells; a folder takes what lies in it, and each file is a change of its own. */
export const removeFile = (context: SimulationContext<GoogleState>, file: GoogleFile): Array<string> => {
    const { state } = context
    return treeOf(state.files, file).flatMap((gone) => {
        state.files.splice(state.files.indexOf(gone), 1)
        const sheet = state.spreadsheets.findIndex((candidate) => candidate.id === gone.id)
        if (sheet >= 0) state.spreadsheets.splice(sheet, 1)
        return recordChange(context, gone, true)
    })
}

/** A file as the Drive API shows it; `size` counts the bytes of a binary file. */
export const fileResource = (file: GoogleFile): Record<string, unknown> => ({
    kind: "drive#file",
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    ...(file.parentId === null ? {} : { parents: [file.parentId] }),
    createdTime: file.created,
    modifiedTime: file.modified,
    trashed: file.trashed,
    ...(file.content === null ? {} : { size: String(Buffer.from(file.content, "base64").length) }),
    webViewLink: `https://drive.google.com/file/d/${file.id}/view`,
})
