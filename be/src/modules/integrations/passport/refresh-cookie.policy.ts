const REFRESH_COOKIE_NAME = "refresh_token"

/**
 * The name of the refresh cookie of a deployment that names none. A browser keeps one cookie jar for a host whatever the port, so two
 * stacks on `127.0.0.1` (or this one and the app under test) would overwrite and clear each other's session under one name: where the
 * web has a port of its own, the name carries it.
 */
export const defaultRefreshCookieName = (webOrigin: string): string => {
    const { port } = new URL(webOrigin)
    return port === "" ? REFRESH_COOKIE_NAME : `${REFRESH_COOKIE_NAME}_${port}`
}
