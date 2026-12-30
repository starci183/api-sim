"use client"

import type { VendorId } from "@/modules/config"
import type { SimulationActionBody } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useLogWords } from "./useLogWords"
import { useSimulatedNow } from "./useSimulatedNow"
import { useVendorDeed } from "./useVendorDeed"
import { useVendorView } from "./useVendorView"

/** What a vendor's phone knows and does while somebody is played on it. */
export interface PhoneWorld {
    /** The simulator does not answer: the page says so, and the phone stands aside. */
    readonly isDown: boolean
    /** The id and the name of the played person; empty strings until they are read. */
    readonly personId: string
    readonly person: string
    /** Their phone number; an empty string until it is read. */
    readonly phone: string
    /** The vendor's own data, to be read with `modules/vendor-state`. */
    readonly state: unknown
    /** The id of the shop on screen; an empty string until it is read. */
    readonly shop: string
    /** The address the vendor stands at, where its files are served; an empty string until it is read. */
    readonly origin: string
    /** The clock of the status bar, by the time of api-sim; an empty string until it is read. */
    readonly now: string
    /** Writes the time something happened. */
    readonly timeOf: (at: string) => string
    /** Does one action of the vendor as the played person, and says whether it was done; a failure is said on the page. */
    readonly run: (action: string, body: SimulationActionBody) => Promise<boolean>
}

/** What the phone of one vendor is drawn from. A phone that only shows a sample asks the server for nothing. */
export const usePhoneWorld = (vendor: VendorId, isLive: boolean): PhoneWorld => {
    const { times } = useLogWords()
    const { profile } = useCurrentProfile()
    const { view, slot } = useVendorView(vendor, isLive)
    const { run } = useVendorDeed(vendor, isLive)
    const now = useSimulatedNow(isLive)
    return {
        isDown: slot.isError === true,
        personId: profile?.id ?? "",
        person: profile?.name ?? "",
        phone: profile?.phone ?? "",
        state: view?.state,
        shop: view?.shop ?? "",
        origin: view?.origin ?? "",
        now: now === undefined ? "" : times.short(now),
        timeOf: times.short,
        run: async (action, body) => (await run(action, body)) !== undefined,
    }
}
