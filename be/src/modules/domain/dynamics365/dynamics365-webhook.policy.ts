import type {
    SimulationSignature,
    SimulationSignInput,
    SimulationWebhookPolicy,
} from "@modules/platform/simulation-vendor"

const TIMEOUT_MS = 60_000
// the wait before the one retry is not documented
const RETRY_MS = 60_000
const RETRIED: ReadonlySet<number> = new Set([502, 503, 504])

/** A .NET date of a JSON text, whose slashes the service writes escaped. */
const DOTNET_DATE = /"\/Date\((\d+)\)\/"/g

/** Dataverse signs nothing: the only proof is the key in the address or the header chosen at registration. */
const sign = ({ settings }: SimulationSignInput): SimulationSignature => {
    const { webhookAuth, webhookAuthName = "", webhookKey = "" } = settings.values
    return {
        headers:
            webhookAuth === "HttpHeader" && webhookAuthName !== ""
                ? { [webhookAuthName.toLowerCase()]: webhookKey }
                : {},
        signedText: null,
    }
}

/** How Dataverse sends and judges its webhooks: any 2xx arrives, and only 502, 503 and 504 are tried once more. */
export const DYNAMICS_WEBHOOK: SimulationWebhookPolicy = {
    timeoutMs: TIMEOUT_MS,
    retryDelaysMs: [RETRY_MS],
    scheduleIsPublished: false,
    retriesUnreachable: false,
    serialize: (payload) =>
        Buffer.from(JSON.stringify(payload).replaceAll(DOTNET_DATE, (_, ms: string) => `"\\/Date(${ms})\\/"`)),
    sign,
    judge: ({ status }) =>
        status >= 200 && status < 300 ? { ok: true } : { ok: false, failure: "status", retry: RETRIED.has(status) },
}
