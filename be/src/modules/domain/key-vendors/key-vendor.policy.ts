import type { SimulationResponse, SimulationVendor } from "@modules/platform/simulation-vendor"

/** The keys a shop holds for a vendor that publishes no API: nothing else is kept. */
export type KeyStore = Record<string, never>

const nothing = (): SimulationResponse => ({ status: 404, json: { error: "api-sim simulates no call of this vendor" } })

/**
 * A vendor that publishes no API: each shop's account there has an API key id and an API key secret, both typed by the
 * person; the secret is never shown again. There is no route, no webhook, no action and no sample; the two fields are the
 * simulator's assumption.
 */
export const keyVendor = (id: string, title: string): SimulationVendor<KeyStore> => ({
    id,
    title,
    portOffset: null,
    realHosts: [],
    settings: [],
    account: {
        shows: [],
        fields: [
            {
                key: "apiKeyId",
                pattern: /^[A-Za-z0-9._-]{0,64}$/,
                refusal: "An API key id has at most 64 letters, digits, dots, dashes or underscores.",
                initial: "",
                initialElsewhere: () => "",
            },
            {
                key: "apiKeySecret",
                pattern: /^[\x21-\x7e]{8,64}$/,
                refusal: "An API key secret has 8 to 64 characters and no space.",
                secret: true,
            },
        ],
    },
    webhook: null,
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
export const EZCLOUD_VENDOR: SimulationVendor<KeyStore> = keyVendor("ezcloud", "ezCloud")

/** iPOS.vn, the sales software. */
export const IPOS_VENDOR: SimulationVendor<KeyStore> = keyVendor("ipos", "iPOS.vn")
