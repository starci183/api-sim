import { z } from "zod"
import type { ConsentAnswer, ConsentRequest, ConsentState } from "@/modules/types"
import { callSimulation } from "./client"
import { connectionQuery, getVendorView } from "./operations"

/** One open request as any of the four vendors keeps it; each names its client id in its own way. */
const request = z.object({
    id: z.string(),
    clientId: z.string().optional(),
    clientKey: z.string().optional(),
    appId: z.string().optional(),
    redirectUri: z.string(),
    scopes: z.array(z.string()).optional(),
    loginHint: z.string().nullish(),
    offline: z.boolean().optional(),
})

const state = z.object({
    signInRequests: z.array(request).optional(),
    pages: z
        .array(z.object({ id: z.string(), name: z.string(), instagramUsername: z.string().optional() }))
        .optional()
        .catch(undefined),
    account: z.object({ id: z.string(), name: z.string() }).optional().catch(undefined),
})

const toRequest = (read: z.infer<typeof request>): ConsentRequest => ({
    id: read.id,
    clientId: read.clientId ?? read.clientKey ?? read.appId ?? "",
    redirectUri: read.redirectUri,
    scopes: [...new Set(read.scopes ?? [])],
    loginHint: read.loginHint ?? "",
    isOffline: read.offline === true,
})

/** The part of a vendor's state its permission page reads; a state without it holds no open request. */
const readConsentState = (value: unknown): ConsentState => {
    const read = state.safeParse(value).data
    return {
        requests: (read?.signInRequests ?? []).map((each) => toRequest(each)),
        pages: (read?.pages ?? []).map((page) => ({
            id: page.id,
            name: page.name,
            instagram: page.instagramUsername ?? "",
        })),
        account: read?.account,
    }
}

/** `GET /_sim/state/:vendor`, as far as its permission page reads it. */
export const getConsentState = (vendor: string, shop?: string): Promise<ConsentState> =>
    getVendorView(vendor, { shop }).then((view) => readConsentState(view.state))

const signedIn = z.object({ result: z.object({ redirectTo: z.string() }) })

/** `POST /_sim/:vendor/sign-in`: the answer on the permission page; says where the browser goes back to. */
export const postSignIn = async (vendor: string, body: ConsentAnswer, shop?: string): Promise<string> => {
    const answer = await callSimulation({
        method: "POST",
        path: `/${encodeURIComponent(vendor)}/sign-in${connectionQuery({ shop })}`,
        body,
        answer: signedIn,
    })
    return answer.result.redirectTo
}
