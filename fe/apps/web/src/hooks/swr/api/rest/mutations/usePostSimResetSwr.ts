import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postReset } from "@/modules/api"
import { useShopScope } from "@/hooks/zustand/shop-scope"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const POST_SIM_RESET_SWR_KEY = "POST_SIM_RESET_SWR_KEY"

/** Puts one vendor of the shop on screen back to its first state. */
export const usePostSimResetSwr = (): SWRMutationResponse<unknown, Error, ReadonlyArray<string>, string> => {
    const { shop } = useShopScope()
    return useSWRMutation<unknown, Error, ReadonlyArray<string>, string>(
        [POST_SIM_RESET_SWR_KEY, shop ?? ""],
        (_key: ReadonlyArray<string>, options: MutationOptions) => postReset(options.arg, shop),
    )
}
