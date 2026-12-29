/** The largest body of a vendor action: an action may carry a picture as a `data:` URL (`picture.policy.ts`). */
export const ACTION_BODY_LIMIT_BYTES: number = 1.5 * 1024 * 1024

/**
 * True for a request that may carry a body of {@link ACTION_BODY_LIMIT_BYTES}: a `POST` to `/_sim/:vendor/:action`, the
 * one control door with two segments that takes one, or to `/mcp`, whose `run_action` carries the same input (express
 * ignores case and a final slash). Every other keeps the default limit.
 */
export const isActionRequest = (method: string | undefined, url: string | undefined): boolean => {
    const segments = (url?.split("?", 1)[0] ?? "").split("/")
    if (segments.at(-1) === "") segments.pop()
    const [, root, vendor, action] = segments
    if (method === "POST" && segments.length === 2 && root?.toLowerCase() === "mcp") return true
    return method === "POST" && segments.length === 4 && root?.toLowerCase() === "_sim" && Boolean(vendor && action)
}
