import { json } from "express"
import { ACTION_BODY_LIMIT_BYTES, isActionRequest } from "./action-body.policy"

/** The content type the parser of action bodies reads. */
const JSON_TYPE = /^application\/json\b/i

/**
 * Reads the JSON body of a vendor action up to its larger limit. It runs before the default parser, which then leaves
 * the body alone; any other request passes untouched.
 */
export const actionBodyParser = (): ReturnType<typeof json> => {
    const parse = json({
        limit: ACTION_BODY_LIMIT_BYTES,
        type: (request) =>
            isActionRequest(request.method, request.url) && JSON_TYPE.test(request.headers["content-type"] ?? ""),
    })
    // Its own name: Nest adds no default JSON parser to an app that already has a middleware named `jsonParser`.
    const actionBody: typeof parse = (request, response, next) => parse(request, response, next)
    return actionBody
}
