"use client"

import { useTranslations } from "next-intl"
import type { VendorId } from "@/modules/config"
import type {
    NamedCall,
    SimulationLogEntry,
    SimulationProfile,
    SimulationVendorView,
    VendorCalls,
} from "@/modules/types"
import { isSample } from "./sim.shared"
import { useLogWords } from "./useLogWords"
import type { LoggedCall } from "./useSimulationLog"
import { useWebhookWords } from "./useWebhookWords"

/** What the names are read from. */
interface NameSources {
    /** What the calls of the app are named, at every vendor. */
    readonly calls: VendorCalls
    /** The vendors behind the lines, where the names behind the ids are found. */
    readonly views: ReadonlyArray<SimulationVendorView> | undefined
    readonly profiles: ReadonlyArray<SimulationProfile> | undefined
}

/** The name of a call of the app, or the call itself where the vendor has no name for it. */
const callName = (entry: SimulationLogEntry, calls: ReadonlyArray<NamedCall>): string => {
    const [named] = calls
        .filter((call) => call.method === entry.method && entry.target.startsWith(call.path))
        .filter((call) => call.holds === undefined || `${entry.target} ${entry.requestBody}`.includes(call.holds))
        .toSorted(
            (one, other) =>
                Number(other.holds !== undefined) - Number(one.holds !== undefined) ||
                other.path.length - one.path.length,
        )
    return named?.label ?? `${entry.method} ${entry.target}`
}

/** The steps of a control address after its door: `/_sim/zalo/messages?x` is `zalo`, `messages`. */
const stepsOf = (target: string): ReadonlyArray<string> => (target.split("?")[0] ?? "").split("/").slice(2)

/** The first step of every control address the log has its own words for. */
const NAMED_DOORS = ["app", "mode", "retry-speed", "world", "reset", "clock", "profiles", "shops"] as const

/** What a line of the log is called: an act by its button, a call by what it is for, a webhook by what it tells. */
export const useCallNames = (sources: NameSources): ((call: LoggedCall) => string) => {
    const t = useTranslations("workbench")
    const acts = useTranslations("app.log.acts")
    const words = useLogWords()
    const webhookOf = useWebhookWords((of) => sources.views?.find(({ id }) => id === of)?.state, sources.profiles)

    const actName = (entry: SimulationLogEntry): string => {
        const [door = "", step = ""] = stepsOf(entry.target)
        const label = `actions.${door}.${step}.label`
        if (t.has(label)) return t(label)
        const named = NAMED_DOORS.find((each) => each === door)
        return named === undefined ? `${entry.method} ${entry.target}` : acts(named)
    }
    return ({ entry, delivery }) => {
        if (isSample(entry)) return t("stage.sampleTitle")
        if (entry.kind === "control") return actName(entry)
        if (delivery !== undefined) return webhookOf({ delivery, entry, isEarlier: false }).title
        const vendor: VendorId | undefined = words.vendorIdOf(entry.vendor)
        return callName(entry, vendor === undefined ? [] : sources.calls[vendor])
    }
}
