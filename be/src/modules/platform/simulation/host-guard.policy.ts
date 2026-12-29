import type { HostCall } from "./simulation-runtime.contracts"

const LOOPBACK_NAMES: ReadonlyArray<string> = ["127.0.0.1", "localhost", "[::1]"]
const HOST = /^(\[[^\]]*\]|[^:]*)(?::\d{1,5})?$/

/** A host name as a URL writes it: an IPv6 literal in brackets. */
export const bracketed = (host: string): string => (host.includes(":") && !host.startsWith("[") ? `[${host}]` : host)

/** The public name of a vendor under the simulator's domain; null on a developer's machine. */
export const vendorHost = (vendorId: string, vendorDomain: string | undefined): string | null =>
    vendorDomain === undefined ? null : `${vendorId}.${vendorDomain}`

/** Whether a `Host` header names this machine or one of `others`, with or without a port; anything else is refused. */
export const isAllowedHost = ({ header, publicHost, others }: HostCall): boolean => {
    const name = HOST.exec((header ?? "").toLowerCase())?.[1]?.replace(/\.$/, "")
    if (name === undefined || name === "") return false
    return [...LOOPBACK_NAMES, bracketed(publicHost), ...others].some((allowed) => allowed.toLowerCase() === name)
}
