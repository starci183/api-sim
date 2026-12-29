import useSWR, { type SWRResponse } from "swr"
import { getConsentState } from "@/modules/api"
import type { ConsentState, ConsentVendorId } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_CONSENT_SWR_KEY = "GET_SIM_CONSENT_SWR_KEY"

/** The open permission requests of one vendor, read again every second. */
export const useGetSimConsentSwr = (vendor: ConsentVendorId, shop?: string): SWRResponse<ConsentState, Error> =>
    useSWR<ConsentState, Error>([GET_SIM_CONSENT_SWR_KEY, vendor, shop ?? ""], () => getConsentState(vendor, shop), {
        refreshInterval: 1000,
    })
