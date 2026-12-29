import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { useShopAccount } from "@/hooks/zustand/shop-scope"
import { putMode } from "@/modules/api"
import { connectionOf } from "@/modules/setup"
import type { SimulationModeChange } from "@/modules/types"

/** What the write takes. */
interface ModeWrite {
    readonly vendor: string
    readonly change: SimulationModeChange
}

interface MutationOptions {
    readonly arg: ModeWrite
}

type Response = SWRMutationResponse<unknown, Error, ReadonlyArray<string>, ModeWrite>

/** The cache key of this write. */
export const PUT_SIM_MODE_SWR_KEY = "PUT_SIM_MODE_SWR_KEY"

/** Sets how one vendor behaves. */
export const usePutSimModeSwr = (): Response => {
    const { shop, account } = useShopAccount()
    return useSWRMutation(
        [PUT_SIM_MODE_SWR_KEY, shop ?? "", account ?? ""],
        (_key: string[], { arg }: MutationOptions) =>
            putMode(arg.vendor, arg.change, connectionOf(arg.vendor, shop, account)),
    )
}
