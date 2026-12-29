"use client"

import { useTranslations } from "next-intl"
import type { VendorId } from "@/modules/config"
import type { SimulationActionOutcome, WorkbenchOutcome } from "@/modules/types"
import { isWebAddress } from "./sim.shared"

const textIn = (result: unknown, key: string): string => {
    if (typeof result !== "object" || result === null) return ""
    const value: unknown = new Map<string, unknown>(Object.entries(result)).get(key)
    return typeof value === "string" || typeof value === "boolean" ? String(value) : ""
}

/** What to say of an action that is done: nothing when its webhook is on screen, else where it leads or why none was sent. */
export const useActionOutcome = (
    vendor: VendorId,
): ((actionId: string, outcome: SimulationActionOutcome) => WorkbenchOutcome | null) => {
    const t = useTranslations("workbench.outcome")
    return (actionId, outcome) => {
        const plain = (key: string): WorkbenchOutcome => ({
            title: t(`${key}.title`),
            description: t(`${key}.description`),
            href: "",
            hrefLabel: "",
        })
        const address = textIn(outcome.result, "redirectTo")
        if (address !== "") {
            const isOpen = isWebAddress(address)
            return { ...plain("signedIn"), href: isOpen ? address : "", hrefLabel: isOpen ? t("signedIn.action") : "" }
        }
        const verified = textIn(outcome.result, "verified")
        if (verified !== "") return plain(verified === "true" ? "verified" : "notVerified")
        if (outcome.deliveryIds.length > 0) return null
        const skipped = textIn(outcome.result, "skipped")
        // the state without an address is drawn on the other side, with the field that ends it
        if (skipped === "no-address") return null
        if (t.has(`skipped.${skipped}.title`)) return plain(`skipped.${skipped}`)
        if (t.has(`silent.${actionId}.title`)) return plain(`silent.${actionId}`)
        return t.has(`silent.${vendor}.any.title`) ? plain(`silent.${vendor}.any`) : plain("silent.any")
    }
}
