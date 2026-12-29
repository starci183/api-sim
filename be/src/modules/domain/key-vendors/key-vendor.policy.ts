import type { SimulationResponse, SimulationVendor } from "@modules/platform/simulation-vendor"

/** The keys a shop holds for a vendor that publishes no API: nothing else is kept. */
export type KeyStore = Record<string, never>

const nothing = (): SimulationResponse => ({ status: 404, json: { error: "api-sim simulates no call of this vendor" } })

/**
 * A vendor that publishes no API: each shop keeps an API key id and secret for it, both typed by the person. There is no
 * route, no webhook, no action and no sample; the two fields are the simulator's assumption.
 */
export const keyVendor = (id: string, title: string, portOffset: number): SimulationVendor<KeyStore> => ({
    id,
    title,
    portOffset,
    realHosts: [],
    settings: [
        { key: "apiKeyId", kind: "text", initial: "" },
        { key: "apiKeySecret", kind: "secret", initial: "" },
    ],
    webhook: {
        timeoutMs: 1,
        retryDelaysMs: [],
        scheduleIsPublished: false,
        retriesUnreachable: false,
        serialize: () => Buffer.alloc(0),
        sign: () => ({ headers: {}, signedText: null }),
        judge: () => ({ ok: true }),
    },
    routes: [],
    actions: [],
    seed: () => ({}),
    owns: () => false,
    serverError: nothing,
    expiredToken: nothing,
    notFound: nothing,
    expireTokens: () => false,
})

/** ezCloud, the hotel software. */
export const EZCLOUD_VENDOR: SimulationVendor<KeyStore> = keyVendor("ezcloud", "ezCloud", 26)

/** iPOS.vn, the sales software. */
export const IPOS_VENDOR: SimulationVendor<KeyStore> = keyVendor("ipos", "iPOS.vn", 27)
