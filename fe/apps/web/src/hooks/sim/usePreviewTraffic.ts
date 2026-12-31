"use client"

import { useState } from "react"
import { mapSlot } from "@/hooks/slot"
import { VENDOR_IDS, type VendorId } from "@/modules/config"
import { onTheirWay } from "@/modules/simulation"
import type { DataSlot, TrafficChosen, TrafficFailure, TrafficRow, VendorCalls } from "@/modules/types"
import { useTrafficLines } from "./useTrafficLines"
import { isSample } from "./sim.shared"
import { useCallNames } from "./useCallNames"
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
    readonly chosen: TrafficChosen | null
    /** The newest webhook the app failed and has not taken since; null while there is none. */
    readonly failure: TrafficFailure | null
    /** The simulator does not answer: the page says so once. */
    readonly isDown: boolean
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
    readonly reload: () => void
}

/** How many lines stand beside a phone, of one vendor and of a story over several; the log has them all. */
const SHOWN_LINES = { one: 5, several: 8 } as const

/** A webhook the log has while what it carries is still being read: it has no name yet, and stands as on its way a moment longer. */
const isUnread = ({ entry, delivery }: LoggedCall): boolean => entry.kind === "webhook" && delivery === undefined

const isTraffic = (call: LoggedCall): boolean =>
    (call.entry.kind !== "control" && !isUnread(call)) || isSample(call.entry)

/**
 * The webhooks and the calls of one vendor in the order they happened, the newest first, in the reader's words. While a story is
 * on screen they are those of every vendor it reaches, each line with the vendor it is of.
 */
export const usePreviewTraffic = (vendor: VendorId | undefined, calls: VendorCalls): PreviewTrafficRead => {
    const [picked, setPicked] = useState("")
    const vendors = useStoryVendors(vendor)
    const [first = VENDOR_IDS[0]] = vendors
    const isDown = useVendorView(vendor ?? first).slot.isError === true
    const isMixed = vendors.length > 1 || first !== vendor
    const { profiles } = useProfiles()
    const words = useLogWords()
    const now = useSimulatedNow() ?? ""
    const log = useSimulationLog({
        ...(isMixed ? { vendor: undefined, among: vendors } : { vendor: first }),
        kind: undefined,
        query: "",
        isFailedOnly: false,
        line: "",
    })
    const nameOf = useWebhookWords((of) => log.views?.find(({ id }) => id === of)?.state, profiles)
    const titleOf = useCallNames({ calls, views: log.views, profiles })

    const lineOf = useTrafficLines({ nameOf, titleOf, profiles, first, isMixed })
    const shown = mapSlot(log.slot, (logged) => logged.filter((call) => isTraffic(call)))
    const lines = "items" in shown ? (shown.items ?? []) : []
    const entries = lines.map(({ entry }) => entry)
    const sending = onTheirWay(log.views, entries, now)
    const open = lines.find(({ entry }) => entry.id === picked) ?? lines[0]
    // a webhook a later try brought through is not broken any more
    const broken = lines.find(
        ({ entry, delivery }) =>
            entry.kind === "webhook" &&
            words.isFailure(entry) &&
            delivery !== undefined &&
            delivery.state !== "delivered",
    )
    const failure = broken?.delivery === undefined ? null : lineOf.failureOf(broken, broken.delivery)
    return {
        slot: mapSlot(shown, (read) =>
            [...sending.map((each) => lineOf.sendingRowOf(each)), ...read.map((line) => lineOf.rowOf(line))].slice(
                0,
                isMixed ? SHOWN_LINES.several : SHOWN_LINES.one,
            ),
        ),
        chosenId: open === undefined ? "" : open.entry.id,
        choose: setPicked,
        chosen: open === undefined ? null : lineOf.chosenOf(open, failure?.replayId ?? ""),
        failure,
        isDown,
        replay: log.replay,
        isReplaying: log.isReplaying,
        reload: log.reload,
    }
}
