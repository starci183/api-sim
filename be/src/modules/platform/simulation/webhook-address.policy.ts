const LOOPBACK_V4 = /^127(?:\.\d{1,3}){3}$/
const MAPPED_LOOPBACK = /^::ffff:(?:127\.|7f)/i

/** Why an address is refused, as a stable code. */
export type AddressRefusal = "malformed" | "scheme" | "real" | "elsewhere"

/** The plain sentence of each refusal. */
export const REFUSAL_SENTENCES: Readonly<Record<AddressRefusal | "unresolvable", string>> = {
    malformed: "The webhook address is not a valid URL.",
    scheme: "The webhook address must start with http:// or https:// and carry no user name.",
    real: "This is a host of a real vendor; the simulator never sends a webhook there.",
    elsewhere: "This host may not receive webhooks; list it in SIM_WEBHOOK_HOSTS to allow it.",
    unresolvable: "The host of the webhook address cannot be resolved.",
}

/** The host of an address, or why it has none. */
export type WebhookHost = HostFound | HostRefused

/** An address with a host. */
export interface HostFound {
    /** The host name to resolve and check. */
    readonly host: string
}

/** An address that cannot take a webhook. */
export interface HostRefused {
    /** Why the address has no usable host. */
    readonly refusal: AddressRefusal
}

/** The host name of a webhook address, without brackets or a trailing dot, or the reason it has none. */
export const webhookHost = (url: string): WebhookHost => {
    if (!URL.canParse(url)) return { refusal: "malformed" }
    const parsed = new URL(url)
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username !== "" || parsed.password !== "")
        return { refusal: "scheme" }
    return { host: parsed.hostname.replaceAll(/^\[|\]$/g, "").replace(/\.$/, "") }
}

/** Whether a host is, or lies under, a real host of a vendor. */
export const isRealHost = (host: string, realHosts: ReadonlyArray<string>): boolean =>
    realHosts.some((real) => host === real.toLowerCase() || host.endsWith(`.${real.toLowerCase()}`))

/** Whether an IP address stays on this machine. */
export const isLoopback = (address: string): boolean =>
    LOOPBACK_V4.test(address) || address === "::1" || MAPPED_LOOPBACK.test(address)

/** Where the simulator runs and whom its operator listed. */
export interface WebhookReach {
    /** Hosts the operator listed, which may always receive. */
    readonly allowedHosts: ReadonlyArray<string>
    /** True behind a public domain, where this machine is the server itself and not the developer's. */
    readonly isPublic: boolean
}

/** Whether the resolved addresses of a host may receive a webhook: the host was listed, or, off the internet, all of them are this machine. */
export const mayReceive = (
    host: string,
    addresses: ReadonlyArray<string>,
    { allowedHosts, isPublic }: WebhookReach,
): boolean => {
    if (addresses.length === 0) return false
    if (allowedHosts.some((allowed) => allowed.toLowerCase().replaceAll(/^\[|\]$/g, "") === host)) return true
    return !isPublic && addresses.every((address) => isLoopback(address))
}
