"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { mapSlot } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { onTheirWay } from "@/modules/simulation"
import type {
    DataSlot,
    LogDetailView,
    NamedCall,
    SimulationDelivery,
    SimulationLogEntry,
    TrafficRow,
} from "@/modules/types"
import { useLogDetail } from "./useLogDetail"
import { useLogWords } from "./useLogWords"
import { useProfiles } from "./useProfiles"
import { useSimulatedNow } from "./useSimulatedNow"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"
import { useVendorView } from "./useVendorView"
import { useWebhookWords } from "./useWebhookWords"

/** What the app received and sent, and the line that is looked at. */
export interface PreviewTrafficRead {
    readonly slot: DataSlot<ReadonlyArray<TrafficRow>>
    /** The line that is looked at: the newest until the reader chooses one. */
    readonly chosenId: string
    readonly choose: (id: string) => void
    readonly detail: LogDetailView | null
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
    readonly reload: () => void
}

/** How many lines stand beside a phone; the log has them all. */
const SHOWN_LINES = 5

/** An answer the simulator showed because no app is connected; it stands among the calls, marked as what it is. */
const isSample = (entry: SimulationLogEntry): boolean =>
    entry.kind === "control" && entry.target.includes(`/${entry.vendor}/sample-`)

const isTraffic = ({ entry }: LoggedCall): boolean => entry.kind !== "control" || isSample(entry)

/** The name of a call of the app, or the call itself where the vendor's preview has no name for it. */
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

/** The webhooks and the calls of one vendor in the order they happened, the newest first, in the reader's words. */
export const usePreviewTraffic = (vendor: VendorId, calls: ReadonlyArray<NamedCall>): PreviewTrafficRead => {
    const t = useTranslations("workbench")
    const [chosen, setChosen] = useState("")
    const { view } = useVendorView(vendor)
    const { profiles } = useProfiles()
    const nameOf = useWebhookWords(vendor, view?.state, profiles)
    const words = useLogWords()
    const detailOf = useLogDetail()
    const now = useSimulatedNow() ?? ""
    const log = useSimulationLog({ vendor, kind: undefined, query: "", isFailedOnly: false, line: 0 })

    const titleOf = ({ entry, delivery }: LoggedCall): string => {
        if (isSample(entry)) return t("stage.sampleTitle")
        return delivery === undefined ? callName(entry, calls) : nameOf({ delivery, entry, isEarlier: false }).title
    }
    const rowOf = (call: LoggedCall): TrafficRow => {
        const { isFailure, label } = words.resultOf(call.entry, call.delivery)
        return {
            id: String(call.entry.sequence),
            title: titleOf(call),
            time: words.times.exact(call.entry.at),
            label: isSample(call.entry) ? t("stage.sample") : label,
            isFailure,
            isSending: false,
            isSample: isSample(call.entry),
        }
    }
    // a webhook has its line in the log only once the app has answered; until then it stands here, where that line will
    const sendingRowOf = (delivery: SimulationDelivery): TrafficRow => ({
        id: `sending-${delivery.id}`,
        title: nameOf({ delivery, entry: undefined, isEarlier: false }).title,
        time: t("stage.awaiting"),
        label: t("received.sending"),
        isFailure: false,
        isSending: true,
    })
    const shown = mapSlot(log.slot, (logged) => logged.filter((call) => isTraffic(call)))
    const lines = "items" in shown ? shown.items : undefined
    const entries = lines?.map(({ entry }) => entry) ?? []
    const sending = onTheirWay(view, entries, now)
    const open = lines?.find(({ entry }) => String(entry.sequence) === chosen) ?? lines?.[0]
    return {
        slot: mapSlot(shown, (read) =>
            [...sending.map((each) => sendingRowOf(each)), ...read.map((line) => rowOf(line))].slice(0, SHOWN_LINES),
        ),
        chosenId: open === undefined ? "" : String(open.entry.sequence),
        choose: setChosen,
        detail: open === undefined ? null : detailOf(open),
        replay: log.replay,
        isReplaying: log.isReplaying,
        reload: log.reload,
    }
}
