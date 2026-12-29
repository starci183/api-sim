import type { SimulationRoute } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleError, googleOk } from "./google-answer.policy"
import { fileResource, reaches } from "./google-file.policy"
import { googleRoute } from "./google-route.policy"
import { GOOGLE_SCOPES } from "./google.templates"
import { stopChannel, watch } from "./google-watch.policy"

const PAGE_DEFAULT = 100
const PAGE_MAX = 1000

const list = googleRoute("GET", "/drive/v3/changes", GOOGLE_SCOPES.driveRead, (request, context, caller) => {
    const token = request.query.get("pageToken")
    const from = Number(token)
    const size = Number(request.query.get("pageSize") ?? PAGE_DEFAULT)
    const all = context.state.changes
    if (
        token === null ||
        !Number.isInteger(from) ||
        from < 0 ||
        from > all.length ||
        !Number.isInteger(size) ||
        size < 1
    )
        return googleError(400, "invalid", "Invalid Value")
    const own = all
        .map((change, index) => ({ change, after: index + 1 }))
        .filter(({ change, after }) => after > from && change.profileId === caller.profile.id)
    const page = own.slice(0, Math.min(size, PAGE_MAX))
    const changes = page.flatMap(({ change }) => {
        const file = context.state.files.find((candidate) => candidate.id === change.fileId)
        // a removed file is gone, so its id alone says whether these scopes ever reached it
        if (!reaches(caller.scopes, GOOGLE_SCOPES.driveRead, { id: change.fileId })) return []
        return [
            {
                kind: "drive#change",
                changeType: "file",
                type: "file",
                fileId: change.fileId,
                time: change.at,
                removed: change.removed,
                ...(file && !change.removed ? { file: fileResource(file) } : {}),
            },
        ]
    })
    return googleOk({
        kind: "drive#changeList",
        changes,
        ...(own.length > page.length
            ? { nextPageToken: String(page.at(-1)?.after ?? from) }
            : { newStartPageToken: String(all.length) }),
    })
})

/** The Drive changes API: the start token, the list and the watch. */
export const GOOGLE_CHANGES_ROUTES: ReadonlyArray<SimulationRoute<GoogleState>> = [
    googleRoute("GET", "/drive/v3/changes/startPageToken", GOOGLE_SCOPES.driveRead, (_, context) =>
        googleOk({ kind: "drive#startPageToken", startPageToken: String(context.state.changes.length) }),
    ),
    list,
    googleRoute("POST", "/drive/v3/changes/watch", GOOGLE_SCOPES.driveRead, (request, context, caller) =>
        request.query.get("pageToken") === null
            ? googleError(400, "required", "Required parameter: pageToken")
            : watch(request, context, `changes:${caller.profile.id}`),
    ),
    googleRoute("POST", "/drive/v3/channels/stop", GOOGLE_SCOPES.driveRead, stopChannel),
]
