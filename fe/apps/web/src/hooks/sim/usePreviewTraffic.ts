"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { mapSlot } from "@/hooks/slot"
import { VENDOR_IDS, type VendorId } from "@/modules/config"
import { logLineHref } from "@/modules/routes"
import { onTheirWay } from "@/modules/simulation"
import type {
    DataSlot,
    LogDetailView,
    NamedCall,
    SimulationDelivery,
    SimulationLogEntry,
    TrafficRow,
    VendorCalls,
} from "@/modules/types"
import { useLogDetail } from "./useLogDetail"
import { useLogWords } from "./useLogWords"
import { useProfiles } from "./useProfiles"
import { useSimulatedNow } from "./useSimulatedNow"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"
import { useStoryVendors } from "./useStoryVendors"
import { useVendorView } from "./useVendorView"
import { useWebhookWords } from "./useWebhookWords"

/** What the app received and sent, and the line that is looked at. */
export interface PreviewTrafficRead {
    readonly slot: DataSlot<ReadonlyArray<TrafficRow>>
    /** The line that is looked at: the newest until the reader chooses one. */
    readonly chosenId: string
    readonly choose: (id: string) => void
    readonly detail: LogDetailView | null
    /** The log with that line open. */
    readonly contentHref: string
    /** The simulator does not answer: the page says so once. */
    readonly isDown: boolean
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
    readonly reload: () => void
}

/** How many lines stand beside a phone, of one vendor and of a story over several; the log has them all. */
const SHOWN_LINES = { one: 5, several: 8 } as const

/** An answer the simulator showed because no app is connected; it stands among the calls, marked as what it is. */
const isSample = (entry: SimulationLogEntry): boolean =>
    entry.kind === "control" && entry.target.includes(`/${entry.vendor}/sample-`)

/** A webhook the log has while what it carries is still being read: it has no name yet, and stands as on its way a moment longer. */
const isUnread = ({ entry, delivery }: LoggedCall): boolean => entry.kind === "webhook" && delivery === undefined

const isTraffic = (call: LoggedCall): boolean =>
    (call.entry.kind !== "control" && !isUnread(call)) || isSample(call.entry)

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

/**
 * The webhooks and the calls of one vendor in the order they happened, the newest first, in the reader's words. While a story is
 * on screen they are those of every vendor it reaches, each line with the vendor it is of.
 */
export const usePreviewTraffic = (vendor: VendorId | undefined, calls: VendorCalls): PreviewTrafficRead => {
    const t = useTranslations("workbench")
    const [chosen, setChosen] = useState("")
    const vendors = useStoryVendors(vendor)
    const [first = VENDOR_IDS[0]] = vendors
    const isDown = useVendorView(vendor ?? first).slot.isError === true
    const isMixed = vendors.length > 1 || first !== vendor
    const { profiles } = useProfiles()
    const words = useLogWords()
    const detailOf = useLogDetail()
    const now = useSimulatedNow() ?? ""
    const log = useSimulationLog({
        ...(isMixed ? { vendor: undefined, among: vendors } : { vendor: first }),
        kind: undefined,
        query: "",
        isFailedOnly: false,
        line: 0,
    })
    const nameOf = useWebhookWords((of) => log.views?.find(({ id }) => id === of)?.state, profiles)
    const vendorOf = (id: string): VendorId => words.vendorIdOf(id) ?? first
    const markOf = (id: string) => (isMixed ? { vendor: vendorOf(id) } : {})

    const titleOf = ({ entry, delivery }: LoggedCall): string => {
        if (isSample(entry)) return t("stage.sampleTitle")
        return delivery === undefined
            ? callName(entry, calls[vendorOf(entry.vendor)])
            : nameOf({ delivery, entry, isEarlier: false }).title
    }
    const rowOf = (call: LoggedCall): TrafficRow => {
        const { isFailure, label } = words.resultOf(call.entry, call.delivery)
        return {
            id: String(call.entry.sequence),
            ...markOf(call.entry.vendor),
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
        ...markOf(delivery.vendor),
        title: nameOf({ delivery, entry: undefined, isEarlier: false }).title,
        time: t("stage.awaiting"),
        label: t("received.sending"),
        isFailure: false,
        isSending: true,
    })
    const shown = mapSlot(log.slot, (logged) => logged.filter((call) => isTraffic(call)))
    const lines = "items" in shown ? shown.items : undefined
    const entries = lines?.map(({ entry }) => entry) ?? []
    const sending = onTheirWay(log.views, entries, now)
    const open = lines?.find(({ entry }) => String(entry.sequence) === chosen) ?? lines?.[0]
    return {
        slot: mapSlot(shown, (read) =>
            [...sending.map((each) => sendingRowOf(each)), ...read.map((line) => rowOf(line))].slice(
                0,
                isMixed ? SHOWN_LINES.several : SHOWN_LINES.one,
            ),
        ),
        chosenId: open === undefined ? "" : String(open.entry.sequence),
        choose: setChosen,
        detail: open === undefined ? null : detailOf(open),
        contentHref: open === undefined ? "" : logLineHref(vendorOf(open.entry.vendor), String(open.entry.sequence)),
        isDown,
        replay: log.replay,
        isReplaying: log.isReplaying,
        reload: log.reload,
    }
}
