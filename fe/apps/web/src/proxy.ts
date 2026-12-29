import { createProxy, type LocaleProxy } from "@starci/next-i18n/proxy"
import { NextResponse, type NextRequest } from "next/server"
import { simApiOrigin, simPublicHost } from "@/modules/config"
import { i18n } from "@/modules/i18n"

const negotiateLocale: LocaleProxy = createProxy(i18n)

/** The names this computer answers to. Any other `Host` is a page that resolved a foreign name to this machine. */
const LOCAL_HOSTS: ReadonlySet<string> = new Set(["127.0.0.1", "localhost", "[::1]"])

const hostName = (host: string): string => host.toLowerCase().replace(/:\d+$/, "")

/**
 * Refuses a foreign `Host`, forwards `/_sim` to the control API at run time (method, body, `Origin` and `Sec-Fetch`
 * headers as they came), and negotiates the locale of every other path.
 */
export const proxy = (request: NextRequest): Response => {
    const host = hostName(request.headers.get("host") ?? "")
    const allowed = LOCAL_HOSTS.has(host) || (simPublicHost() !== "" && host === hostName(simPublicHost()))
    if (!allowed) return new Response("Forbidden", { status: 403 })
    const { pathname, search } = request.nextUrl
    if (pathname === "/_sim" || pathname.startsWith("/_sim/")) {
        return NextResponse.rewrite(new URL(`${pathname}${search}`, simApiOrigin()))
    }
    return negotiateLocale(request)
}

/** Every request passes the host check, the built files too. */
export const config = {
    matcher: "/:path*",
}
