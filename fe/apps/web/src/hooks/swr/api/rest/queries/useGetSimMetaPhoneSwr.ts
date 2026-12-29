import useSWR, { type SWRResponse } from "swr"
import { getMetaPhoneView } from "@/modules/api"
import type { MetaPhoneView } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_META_PHONE_SWR_KEY = "GET_SIM_META_PHONE_SWR_KEY"

/** Meta as one shop is connected there, read again every second; not asked until the shop is known. */
export const useGetSimMetaPhoneSwr = (shop: string | undefined): SWRResponse<MetaPhoneView, Error> =>
    useSWR<MetaPhoneView, Error>(
        shop === undefined ? null : [GET_SIM_META_PHONE_SWR_KEY, shop],
        () => getMetaPhoneView(shop ?? ""),
        { refreshInterval: 1000 },
    )
