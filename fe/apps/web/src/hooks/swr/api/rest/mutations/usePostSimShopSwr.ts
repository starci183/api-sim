import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postShop } from "@/modules/api"
import type { Shop } from "@/modules/types"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const POST_SIM_SHOP_SWR_KEY = "POST_SIM_SHOP_SWR_KEY"

/** Makes a shop with this name. */
export const usePostSimShopSwr = (): SWRMutationResponse<Shop, Error, string, string> =>
    useSWRMutation<Shop, Error, string, string>(POST_SIM_SHOP_SWR_KEY, (_key: string, options: MutationOptions) =>
        postShop(options.arg),
    )
