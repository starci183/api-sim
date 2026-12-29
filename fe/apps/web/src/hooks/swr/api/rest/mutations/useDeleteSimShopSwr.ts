import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { deleteShop } from "@/modules/api"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const DELETE_SIM_SHOP_SWR_KEY = "DELETE_SIM_SHOP_SWR_KEY"

/** Removes a shop with its data and keys. */
export const useDeleteSimShopSwr = (): SWRMutationResponse<unknown, Error, string, string> =>
    useSWRMutation<unknown, Error, string, string>(DELETE_SIM_SHOP_SWR_KEY, (_key: string, options: MutationOptions) =>
        deleteShop(options.arg),
    )
