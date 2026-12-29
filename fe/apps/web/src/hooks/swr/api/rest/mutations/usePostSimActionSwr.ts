import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postAction } from "@/modules/api"
import { useShopAccount } from "@/hooks/zustand/shop-scope"
import type { SimulationActionBody, SimulationActionOutcome } from "@/modules/types"

/** Which action runs, by its own path, and with what. */
interface ActionWrite {
    readonly path: string
    readonly body: SimulationActionBody
}

interface MutationOptions {
    readonly arg: ActionWrite
}

/** The cache key of this write. */
export const POST_SIM_ACTION_SWR_KEY = "POST_SIM_ACTION_SWR_KEY"

/** Does one thing at a vendor as an invented person, at the shop on screen; answers the webhooks it made. */
export const usePostSimActionSwr = (): SWRMutationResponse<
    SimulationActionOutcome,
    Error,
    ReadonlyArray<string>,
    ActionWrite
> => {
    const { shop, account } = useShopAccount()
    return useSWRMutation<SimulationActionOutcome, Error, ReadonlyArray<string>, ActionWrite>(
        [POST_SIM_ACTION_SWR_KEY, shop ?? "", account ?? ""],
        (_key: ReadonlyArray<string>, options: MutationOptions) =>
            postAction(options.arg.path, options.arg.body, {
                shop,
                account: options.arg.path.includes("/sepay/") ? account : undefined,
            }),
    )
}
