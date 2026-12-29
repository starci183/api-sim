import { json } from "express"
import { ACTION_BODY_LIMIT_BYTES, isActionRequest, isShopRequest, SHOP_BODY_LIMIT_BYTES } from "./action-body.policy"

/** The content type the parser of action bodies reads. */
const JSON_TYPE = /^application\/json\b/i

type Asked = typeof isActionRequest

const parserOf = (limit: number, isAsked: Asked): ReturnType<typeof json> =>
    json({
        limit,
        type: (request) =>
            isAsked(request.method, request.url) && JSON_TYPE.test(request.headers["content-type"] ?? ""),
    })

/**
 * Reads the JSON body of a vendor action, a shop or a world up to its larger limit. It runs before the default parser, which then leaves
 * the body alone; any other request passes untouched.
 */
export const actionBodyParser = (): ReturnType<typeof json> => {
    const action = parserOf(ACTION_BODY_LIMIT_BYTES, isActionRequest)
    const shop = parserOf(SHOP_BODY_LIMIT_BYTES, isShopRequest)
    // Its own name: Nest adds no default JSON parser to an app that already has a middleware named `jsonParser`.
    const actionBody: typeof action = (request, response, next) => {
        const parse = isShopRequest(request.method, request.url) ? shop : action
        parse(request, response, next)
    }
    return actionBody
}
