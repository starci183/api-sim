"use client"

import { useState } from "react"
import { usePostSimSignInSwr } from "@/hooks/swr"
import type { ConsentChoice, ConsentRequest, ConsentState, ConsentVendorId } from "@/modules/types"
import { consentAnswer, isWebAddress } from "./sim.shared"
import { useLinkShop } from "./useLinkShop"

/** Sending the answer: which button is waiting, and what became of the last try. */
export interface ConsentSending {
    /** The answer on its way, kept until the browser leaves. */
    readonly sending: "allow" | "deny" | null
    /** The answer did not arrive and the request is still open. */
    readonly isSendFailed: boolean
    /** The request as it stood when it was answered: the page keeps drawing it while the browser leaves. */
    readonly answered: ConsentRequest | undefined
    readonly send: (request: ConsentRequest, choice: ConsentChoice) => void
}

/** Sends the answer once and takes the browser to the address the back end gives, never one of this page's own. */
export const useConsentAnswer = (
    vendor: ConsentVendorId,
    reload: () => Promise<ConsentState | undefined>,
): ConsentSending => {
    const post = usePostSimSignInSwr()
    const shop = useLinkShop()
    const [sending, setSending] = useState<"allow" | "deny" | null>(null)
    const [isSendFailed, setIsSendFailed] = useState(false)
    const [answered, setAnswered] = useState<ConsentRequest | undefined>(undefined)
    const run = async (request: ConsentRequest, choice: ConsentChoice): Promise<void> => {
        setSending(choice.allow ? "allow" : "deny")
        setAnswered(request)
        setIsSendFailed(false)
        const address = await post.trigger({ vendor, body: consentAnswer(vendor, choice), shop }).then(
            (to) => to,
            () => undefined,
        )
        if (address !== undefined && isWebAddress(address)) {
            window.location.assign(address)
            return
        }
        // A request that is gone turns the page into the one that says so.
        const state = await reload()
        setSending(null)
        setAnswered(undefined)
        setIsSendFailed(state === undefined || state.requests.some((each) => each.id === request.id))
    }
    return {
        sending,
        isSendFailed,
        answered,
        send: (request, choice) => {
            if (sending === null) void run(request, choice)
        },
    }
}
