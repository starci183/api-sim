"use client"

import { VENDORS, type VendorId } from "@/modules/config"
import { webhookStateOf } from "@/modules/setup"
import type { WebhookState } from "@/modules/types"
import { useVendorView } from "./useVendorView"

/** Whether one vendor reaches the app; nothing until it is read, or for a vendor the app cannot call. */
export const useWebhookState = (vendor: VendorId): WebhookState | null => {
    const { view } = useVendorView(vendor)
    if (view === undefined || !view.hasApi || VENDORS[vendor].keysOnly === true) return null
    return webhookStateOf(view)
}
