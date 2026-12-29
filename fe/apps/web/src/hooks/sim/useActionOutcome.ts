"use client"

import { useTranslations } from "next-intl"
import { silenceOf, type SilentAction } from "@/modules/action-form"
import type { VendorId } from "@/modules/config"
import { settingsTabOf, vendorTabHref } from "@/modules/routes"
import type { WorkbenchOutcome } from "@/modules/types"
import { isWebAddress } from "./sim.shared"

/** An action that is done, with the vendor it was done at. */
type DoneAction = SilentAction & { readonly vendor: VendorId }

/** Why no webhook went out, where the app or its settings can end that. */
const LACKING: ReadonlySet<string> = new Set(["noAddress", "meta.unsubscribed", "google.events", "google.drive"])

/** Why no webhook went out, where a setting decides it. */
const DECIDED_IN_SETTINGS: ReadonlySet<string> = new Set([
    "noAddress",
    "skipped.event-type",
    "skipped.no-code",
    "skipped.privacy",
    "skipped.queued",
])

const textIn = (result: unknown, key: string): string => {
    if (typeof result !== "object" || result === null) return ""
    const value: unknown = new Map<string, unknown>(Object.entries(result)).get(key)
    return typeof value === "string" || typeof value === "boolean" ? String(value) : ""
}

/** What to say of an action that is done: nothing when its webhook is on screen, else where it leads or why none was sent. */
export const useActionOutcome = (): ((done: DoneAction) => WorkbenchOutcome | null) => {
    const t = useTranslations("workbench.outcome")
    const plain = (key: string): WorkbenchOutcome => ({
        title: t(`${key}.title`),
        description: t(`${key}.description`),
        isLacking: false,
        href: "",
        hrefLabel: "",
    })
    const silent = (done: DoneAction): WorkbenchOutcome => {
        const { reason, values } = silenceOf(done)
        const isKnown = t.has(`silent.${reason}`)
        const isInSettings = DECIDED_IN_SETTINGS.has(reason)
        return {
            title: t("silent.title"),
            description: t(`silent.${isKnown ? reason : "any"}`, values),
            isLacking: LACKING.has(reason),
            href: isInSettings ? vendorTabHref(done.vendor, settingsTabOf(done.vendor)) : "",
            hrefLabel: isInSettings ? t("silent.settings") : "",
        }
    }
    return (done) => {
        const { result, deliveryIds } = done.outcome
        const address = textIn(result, "redirectTo")
        if (address !== "") {
            const isOpen = isWebAddress(address)
            return { ...plain("signedIn"), href: isOpen ? address : "", hrefLabel: isOpen ? t("signedIn.action") : "" }
        }
        const verified = textIn(result, "verified")
        if (verified !== "") return plain(verified === "true" ? "verified" : "notVerified")
        return deliveryIds.length > 0 ? null : silent(done)
    }
}
