import { isAllowedHost } from "./host-guard.policy"

/** What the guard reads of a call. */
export interface CallOrigin {
    /** The `Origin` header. */
    readonly origin?: string | undefined
    /** The `Sec-Fetch-Site` header. */
    readonly fetchSite?: string | undefined
    /** The `Host` header. */
    readonly host?: string | undefined
}

/** What is allowed to call. */
export interface OriginRules {
    /** The origin of the screens. */
    readonly uiOrigin: string
    /** The host name accepted besides the names of this machine. */
    readonly publicHost: string
    /** More host names the control API answers to, such as the name of its container. */
    readonly controlHosts?: ReadonlyArray<string> | undefined
}

const NAMES: ReadonlyArray<string> = ["127.0.0.1", "localhost"]

/** The screen origin and its `localhost` or `127.0.0.1` twin. */
const screenOrigins = (uiOrigin: string): Array<string> => {
    const { origin, protocol, hostname, port } = new URL(uiOrigin)
    if (!NAMES.includes(hostname)) return [origin]
    const suffix = port ? `:${port}` : ""
    return NAMES.map((name) => new URL(`${protocol}//${name}${suffix}`).origin)
}

/**
 * Why a call is refused, or null. A call without `Origin` comes from a program; a browser names where it comes from,
 * and only the screens may call. The Host is checked as on the vendor ports.
 */
export const originRefusal = (call: CallOrigin, rules: OriginRules): string | null => {
    const others = rules.controlHosts ?? []
    if (!isAllowedHost({ header: call.host, publicHost: rules.publicHost, others })) return "Unknown Host."
    if (call.fetchSite === "cross-site") return "Calls from another site are refused."
    if (call.origin !== undefined && !screenOrigins(rules.uiOrigin).includes(call.origin))
        return "This Origin may not call the control API."
    return null
}
