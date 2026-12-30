import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"
import { WEBHOOK_WAIT_MS } from "./src/modules/config"

/** The `next/image` remote patterns of the repo-owned statics: the origin and path of NEXT_PUBLIC_STATICS_URL, when the build holds it. */
const staticsPatterns = (): NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> => {
    const base = process.env.NEXT_PUBLIC_STATICS_URL
    if (base === undefined || base === "") return []
    const url = new URL(base)
    return [
        {
            protocol: url.protocol === "https:" ? "https" : "http",
            hostname: url.hostname,
            port: url.port,
            pathname: `${url.pathname.endsWith("/") ? url.pathname.slice(0, -1) : url.pathname}/**`,
        },
    ]
}

/** The request config lives in this app's i18n module. */
const withNextIntl = createNextIntlPlugin("./src/modules/i18n/request.ts")

/** The npm workspace root, used by Turbopack and output tracing. */
const WORKSPACE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")

/** Next config of the web app. */
const nextConfig: NextConfig = {
    output: "standalone",
    reactStrictMode: true,
    // Next cuts a forwarded call after 30 seconds, which is as long as SePay waits for the app: `/_sim` needs more.
    experimental: { rootParams: true, proxyTimeout: WEBHOOK_WAIT_MS },
    outputFileTracingRoot: WORKSPACE_ROOT,
    turbopack: { root: WORKSPACE_ROOT },
    poweredByHeader: false,
    // Without this the locale rewrite of a server bound to 127.0.0.1 is taken for another host and redirects forever.
    skipProxyUrlNormalize: true,
    images: { remotePatterns: staticsPatterns() },
    allowedDevOrigins: ["127.0.0.1"],
    // The sign-in service sends a failed return from Google to an address of its own.
    redirects: async () => [
        { source: "/sign-in", destination: "/auth/signin", permanent: false },
        { source: "/:locale(vi|en)/sign-in", destination: "/:locale/auth/signin", permanent: false },
    ],
    headers: async () => [
        {
            source: "/:path*",
            headers: [
                { key: "X-Frame-Options", value: "DENY" },
                { key: "Referrer-Policy", value: "no-referrer" },
                { key: "X-Robots-Tag", value: "noindex, nofollow" },
            ],
        },
    ],
}

export default withNextIntl(nextConfig)
