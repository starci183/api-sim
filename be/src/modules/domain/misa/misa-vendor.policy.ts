import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { matchesSecret } from "@modules/platform/primitives"
import type { MisaStore } from "./misa.contracts"
import { MISA_ACTIONS } from "./misa-action.policy"
import { misaExpired, misaNotFound, misaServerError } from "./misa-answer.policy"
import { MISA_WEBHOOK, misaHeard } from "./misa-callback.policy"
import { MISA_CATALOGUE_ROUTES } from "./misa-catalogue.policy"
import { MISA_COMPANY_ROUTE } from "./misa-company.policy"
import { MISA_REPORT_ROUTES } from "./misa-report.policy"
import { misaSeed } from "./misa-seed.policy"
import { MISA_TOKEN_ROUTE } from "./misa-token.policy"
import { MISA_VOUCHER_ROUTES } from "./misa-voucher.policy"

/** MISA AMIS accounting: its open API, which queues what an app writes and calls the app back. */
export const MISA_VENDOR: SimulationVendor<MisaStore> = {
    id: "misa",
    title: "MISA AMIS",
    portOffset: 10,
    realHosts: ["developer.misa.vn"],
    settings: [
        { key: "clientId", kind: "text", identity: true, initial: { prefix: "sim_misa_", hex: 16 } },
        { key: "accessCode", kind: "secret", initial: { prefix: "sim_mc_", hex: 32 } },
    ],
    webhook: MISA_WEBHOOK,
    webhookTried: misaHeard,
    routes: [
        MISA_TOKEN_ROUTE,
        MISA_COMPANY_ROUTE,
        ...MISA_CATALOGUE_ROUTES,
        ...MISA_VOUCHER_ROUTES,
        ...MISA_REPORT_ROUTES,
    ],
    actions: MISA_ACTIONS,
    seed: misaSeed,
    // the company of the books: its name is the shop's account at MISA, its code says which company an app speaks of
    account: {
        shows: [],
        fields: [
            {
                key: "companyCode",
                pattern: /^[A-Za-z0-9_-]{2,30}$/,
                refusal: "A company code has 2 to 30 letters, digits, dashes or underscores.",
                initial: "demoshop",
                initialElsewhere: { prefix: "shop", digits: 6 },
                identity: true,
            },
        ],
    },
    dress: (state, shop, place) => {
        state.companyName = place?.name ?? shop.name
        state.companyCode = place?.fields.companyCode ?? ""
    },
    // every call names its app in `ClientID`, the token call too
    owns: ({ headers }, { settings }) => matchesSecret(headers.clientid ?? "", settings.values.clientId ?? ""),
    // a reset or a load leaves the app's tokens living
    keep: (old, fresh) => {
        fresh.tokens = old.tokens
    },
    serverError: misaServerError,
    expiredToken: misaExpired,
    notFound: misaNotFound,
    expireTokens: (state) => {
        for (const token of state.tokens) token.valid = false
        return true
    },
}
