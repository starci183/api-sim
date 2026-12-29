/** The largest body of a vendor action: an action may carry a picture as a `data:` URL (`picture.policy.ts`). */
export const ACTION_BODY_LIMIT_BYTES: number = 1.5 * 1024 * 1024

/** The largest body of a call that carries a world file or the pictures of a shop. */
export const SHOP_BODY_LIMIT_BYTES: number = 8 * 1024 * 1024

/** The parts of the path of a request, without the query and a final slash. */
const segmentsOf = (url: string | undefined): Array<string> => {
    const segments = (url?.split("?", 1)[0] ?? "").toLowerCase().split("/")
    if (segments.at(-1) === "") segments.pop()
    return segments
}

/** True for a request that may carry a body of {@link SHOP_BODY_LIMIT_BYTES}: a new shop, a changed one, a world. */
export const isShopRequest = (method: string | undefined, url: string | undefined): boolean => {
    const [, root, door, id, ...rest] = segmentsOf(url)
    if (root !== "_sim" || rest.length > 0) return false
    if (method === "POST") return (door === "shops" || door === "world") && id === undefined
    return method === "PATCH" && door === "shops" && Boolean(id)
}

/**
 * True for a request that may carry a body of {@link ACTION_BODY_LIMIT_BYTES}: a `POST` to `/_sim/:vendor/:action`, the
 * one control door with two segments that takes one, or to `/mcp`, whose `run_action` carries the same input (express
 * ignores case and a final slash). Every other keeps the default limit.
 */
export const isActionRequest = (method: string | undefined, url: string | undefined): boolean => {
    const segments = segmentsOf(url)
    const [, root, vendor, action] = segments
    if (method === "POST" && segments.length === 2 && root === "mcp") return true
    return method === "POST" && segments.length === 4 && root === "_sim" && Boolean(vendor && action)
}
