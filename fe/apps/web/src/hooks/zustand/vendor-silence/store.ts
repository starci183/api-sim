import { create, type StoreApi, type UseBoundStore } from "zustand"
import type { VendorId } from "@/modules/config"

/** The vendors whose last action made no webhook. */
interface VendorSilenceState {
    /** The newest webhook there was when that action ended; one that comes later ends the silence. */
    readonly silentAfter: Partial<Readonly<Record<VendorId, string>>>
    readonly setSilentAfter: (vendor: VendorId, deliveryId: string | undefined) => void
}

/** What the form of an action tells the webhooks beside it: the two are drawn apart and share only this. */
export const useVendorSilenceStore: UseBoundStore<StoreApi<VendorSilenceState>> = create<VendorSilenceState>()(
    (set) => ({
        silentAfter: {},
        setSilentAfter: (vendor, deliveryId) =>
            set(({ silentAfter }) => ({ silentAfter: { ...silentAfter, [vendor]: deliveryId } })),
    }),
)
