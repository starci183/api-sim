import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { patchShop } from "@/modules/api"
import type { Shop, ShopChange } from "@/modules/types"

/** Which shop changes, and what of it. */
interface ShopWrite {
    readonly id: string
    readonly change: ShopChange
}

interface MutationOptions {
    readonly arg: ShopWrite
}

/** The cache key of this write. */
export const PATCH_SIM_SHOP_SWR_KEY = "PATCH_SIM_SHOP_SWR_KEY"

/** Changes the given fields of one shop. */
export const usePatchSimShopSwr = (): SWRMutationResponse<Shop, Error, string, ShopWrite> =>
    useSWRMutation<Shop, Error, string, ShopWrite>(PATCH_SIM_SHOP_SWR_KEY, (_key: string, options: MutationOptions) =>
        patchShop(options.arg.id, options.arg.change),
    )
