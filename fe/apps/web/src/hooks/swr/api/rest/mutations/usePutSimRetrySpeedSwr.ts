import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { useShopAccount } from "@/hooks/zustand/shop-scope"
import { putRetrySpeed } from "@/modules/api"
import { connectionOf } from "@/modules/setup"
import type { SimulationRetrySpeed } from "@/modules/types"

/** What the write takes. */
interface SpeedWrite {
    readonly vendor: string
    readonly speed: SimulationRetrySpeed
}

interface MutationOptions {
    readonly arg: SpeedWrite
}

type Response = SWRMutationResponse<unknown, Error, ReadonlyArray<string>, SpeedWrite>

/** The cache key of this write. */
export const PUT_SIM_RETRY_SPEED_SWR_KEY = "PUT_SIM_RETRY_SPEED_SWR_KEY"

/** Sets the speed of one vendor's webhook retries. */
export const usePutSimRetrySpeedSwr = (): Response => {
    const { shop, account } = useShopAccount()
    return useSWRMutation(
        [PUT_SIM_RETRY_SPEED_SWR_KEY, shop ?? "", account ?? ""],
        (_key: string[], { arg }: MutationOptions) =>
            putRetrySpeed(arg.vendor, arg.speed, connectionOf(arg.vendor, shop, account)),
    )
}
