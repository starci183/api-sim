import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { useShopAccount } from "@/hooks/zustand/shop-scope"
import { putApp } from "@/modules/api"
import { connectionOf } from "@/modules/setup"
import type { SimulationAppChange } from "@/modules/types"

/** What the write takes. */
interface AppWrite {
    readonly vendor: string
    readonly change: SimulationAppChange
}

interface MutationOptions {
    readonly arg: AppWrite
}

type Response = SWRMutationResponse<unknown, Error, ReadonlyArray<string>, AppWrite>

/** The cache key of this write. */
export const PUT_SIM_APP_SWR_KEY = "PUT_SIM_APP_SWR_KEY"

/** Saves the webhook address and values of one vendor. */
export const usePutSimAppSwr = (): Response => {
    const { shop, account } = useShopAccount()
    return useSWRMutation(
        [PUT_SIM_APP_SWR_KEY, shop ?? "", account ?? ""],
        (_key: string[], { arg }: MutationOptions) =>
            putApp(arg.vendor, arg.change, connectionOf(arg.vendor, shop, account)),
    )
}
