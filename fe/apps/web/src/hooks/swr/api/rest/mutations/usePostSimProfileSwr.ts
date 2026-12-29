import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postProfile } from "@/modules/api"
import type { SimulationProfile, SimulationProfileDraft } from "@/modules/types"

interface MutationOptions {
    readonly arg: SimulationProfileDraft
}

/** The cache key of this write. */
export const POST_SIM_PROFILE_SWR_KEY = "POST_SIM_PROFILE_SWR_KEY"

/** Creates a profile. */
export const usePostSimProfileSwr = (): SWRMutationResponse<SimulationProfile, Error, string, SimulationProfileDraft> =>
    useSWRMutation<SimulationProfile, Error, string, SimulationProfileDraft>(
        POST_SIM_PROFILE_SWR_KEY,
        (_key: string, options: MutationOptions) => postProfile(options.arg),
    )
