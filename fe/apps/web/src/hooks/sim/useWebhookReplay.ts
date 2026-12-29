"use client"

import { useTranslations } from "next-intl"
import { usePostSimReplaySwr } from "@/hooks/swr"
import { VENDOR_NAMES, type VendorId } from "@/modules/config"
import { useSimulationWrite } from "./useSimulationWrite"

/** Sending one webhook again, on whatever screen it is shown. */
export interface WebhookReplay {
    readonly replay: (id: string, vendor: VendorId) => void
    readonly isReplaying: boolean
}

/** Sends a webhook again now and says so when it did not go; `reread` reads what the screen shows of it. */
export const useWebhookReplay = (reread: () => Promise<unknown>): WebhookReplay => {
    const t = useTranslations("workbench.received")
    const post = usePostSimReplaySwr()
    const write = useSimulationWrite()
    const replay = async (id: string, vendor: VendorId): Promise<void> => {
        await write({ run: () => post.trigger(id), failed: t("replayFailed", { vendor: VENDOR_NAMES[vendor] }) })
        await reread()
    }
    return { replay: (id, vendor) => void replay(id, vendor), isReplaying: post.isMutating }
}
