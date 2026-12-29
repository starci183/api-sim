import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postAction } from "@/modules/api"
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

/** Does one thing at a vendor as an invented person; answers the webhooks it made. */
export const usePostSimActionSwr = (): SWRMutationResponse<SimulationActionOutcome, Error, string, ActionWrite> =>
    useSWRMutation<SimulationActionOutcome, Error, string, ActionWrite>(
        POST_SIM_ACTION_SWR_KEY,
        (_key: string, options: MutationOptions) => postAction(options.arg.path, options.arg.body),
    )
