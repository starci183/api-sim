"use client"

import type { ConsentAccount, ConsentChoice, ConsentPage, ConsentRequest, ConsentVendorId } from "@/modules/types"
import { useConsentAnswer, type ConsentSending } from "./useConsentAnswer"
import { useConsentGrants, type ConsentGrants } from "./useConsentGrants"
import { useConsentPerson, type ConsentPerson } from "./useConsentPerson"
import { useConsentRead } from "./useConsentRead"

/** What the page stands in: waiting, a read that failed, a request that cannot be used, or an open request. */
export type ConsentStage = "waiting" | "failed" | "unusable" | "open"

/** One permission page: the request, who answers it, what they hand over and the sending of the answer. */
export interface Consent {
    readonly stage: ConsentStage
    readonly request: ConsentRequest | undefined
    readonly pages: ReadonlyArray<ConsentPage>
    readonly account: ConsentAccount | undefined
    /** False at a vendor that grants an account of a business (an Official Account, a shop) and no person. */
    readonly isByPerson: boolean
    readonly person: ConsentPerson
    readonly grants: ConsentGrants
    readonly sending: ConsentSending["sending"]
    readonly isSendFailed: boolean
    /** Allows with what is ticked, or refuses. */
    readonly answer: (allow: boolean) => void
    readonly retry: () => void
}

/** The vendors whose permission page grants a business and asks nobody to play a person. */
const BUSINESS_VENDORS: ReadonlySet<ConsentVendorId> = new Set(["zalo", "haravan", "sapo"])

/** The request named by `requestId` at one vendor, and everything its page does with it. */
export const useConsent = (vendor: ConsentVendorId, requestId: string): Consent => {
    const read = useConsentRead(vendor)
    const sending = useConsentAnswer(vendor, read.reload)
    const request = sending.answered ?? read.state.requests.find((each) => each.id === requestId)
    const person = useConsentPerson(request?.loginHint ?? "")
    const pages = read.state.pages
    const grants = useConsentGrants(vendor, request, pages)
    const isByPerson = !BUSINESS_VENDORS.has(vendor)
    const stageOf = (): ConsentStage => {
        if (requestId === "") return "unusable"
        if (read.isFailed || (isByPerson && person.isFailed)) return "failed"
        if (read.isLoading || (isByPerson && !person.isReady)) return "waiting"
        return request === undefined ? "unusable" : "open"
    }
    const answer = (allow: boolean): void => {
        if (request === undefined) return
        const choice: ConsentChoice = {
            requestId: request.id,
            allow,
            profileId: person.person?.id ?? "",
            pageIds: grants.pageIds,
            scopes: grants.grantedScopes,
        }
        sending.send(request, choice)
    }
    return {
        stage: stageOf(),
        request,
        pages,
        account: read.state.account,
        isByPerson,
        person,
        grants,
        sending: sending.sending,
        isSendFailed: sending.isSendFailed,
        answer,
        retry: () => {
            void read.reload()
            person.reload()
        },
    }
}
