import useSWR, { type SWRResponse } from "swr"
import { getVendorView } from "@/modules/api"
import { useShopScope } from "@/hooks/zustand/shop-scope"
import type { SimulationVendorView } from "@/modules/types"
import { GET_SIM_VENDOR_VIEW_SWR_KEY } from "./useGetSimVendorViewSwr"

/** The views of several vendors, read together. */
export interface SimViewsRead {
    /** Nothing until every vendor has answered or failed; one that never answered is left out. */
    readonly data: ReadonlyArray<SimulationVendorView> | undefined
    /** Reads each of them again. */
    readonly mutate: () => Promise<unknown>
}

/**
 * One vendor's view at the first account of the shop, under the key of `useGetSimVendorViewSwr`: a page that shows both
 * asks the server once, for the browser lets two calls of one address wait for each other.
 */
const useViewAt = (
    vendor: string,
    shop: string | undefined,
    isWanted: boolean,
): SWRResponse<SimulationVendorView, Error> =>
    useSWR<SimulationVendorView, Error>(
        isWanted ? ([GET_SIM_VENDOR_VIEW_SWR_KEY, vendor, shop ?? "", ""] as const) : null,
        () => getVendorView(vendor, { shop }),
    )

/** The views of the named vendors, for the deliveries behind the log lines. */
export const useGetSimViewsSwr = (vendors: ReadonlyArray<string>): SimViewsRead => {
    const { shop, isReady } = useShopScope()
    const isWanted = (vendor: string): boolean => isReady && vendors.includes(vendor)
    const zalo = useViewAt("zalo", shop, isWanted("zalo"))
    const meta = useViewAt("meta", shop, isWanted("meta"))
    const telegram = useViewAt("telegram", shop, isWanted("telegram"))
    const tiktok = useViewAt("tiktok", shop, isWanted("tiktok"))
    const google = useViewAt("google", shop, isWanted("google"))
    const sepay = useViewAt("sepay", shop, isWanted("sepay"))
    const agoda = useViewAt("agoda", shop, isWanted("agoda"))
    const expedia = useViewAt("expedia", shop, isWanted("expedia"))
    const booking = useViewAt("booking", shop, isWanted("booking"))
    const traveloka = useViewAt("traveloka", shop, isWanted("traveloka"))
    const trip = useViewAt("trip", shop, isWanted("trip"))
    const kiotviet = useViewAt("kiotviet", shop, isWanted("kiotviet"))
    const haravan = useViewAt("haravan", shop, isWanted("haravan"))
    const sapo = useViewAt("sapo", shop, isWanted("sapo"))
    const misa = useViewAt("misa", shop, isWanted("misa"))
    const dynamics365 = useViewAt("dynamics365", shop, isWanted("dynamics365"))
    const byVendor = new Map(
        Object.entries({
            zalo,
            meta,
            telegram,
            tiktok,
            google,
            sepay,
            agoda,
            expedia,
            booking,
            traveloka,
            trip,
            kiotviet,
            haravan,
            sapo,
            misa,
            dynamics365,
        }),
    )
    const reads = vendors.flatMap((vendor) => byVendor.get(vendor) ?? [])
    const isRead = reads.every((read) => read.data !== undefined || read.error !== undefined)
    return {
        data: isRead ? reads.flatMap((read) => read.data ?? []) : undefined,
        mutate: () => Promise.allSettled(reads.map((read) => read.mutate())),
    }
}
