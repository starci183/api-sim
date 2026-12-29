import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { patchProfile } from "@/modules/api"
import type { SimulationProfile, SimulationProfileDraft } from "@/modules/types"

/** What the write takes. */
interface ProfileWrite {
    readonly id: string
    readonly draft: SimulationProfileDraft
}

interface MutationOptions {
    readonly arg: ProfileWrite
}

/** The cache key of this write. */
export const PATCH_SIM_PROFILE_SWR_KEY = "PATCH_SIM_PROFILE_SWR_KEY"

/** Changes a profile. */
export const usePatchSimProfileSwr = (): SWRMutationResponse<SimulationProfile, Error, string, ProfileWrite> =>
    useSWRMutation<SimulationProfile, Error, string, ProfileWrite>(
        PATCH_SIM_PROFILE_SWR_KEY,
        (_key: string, options: MutationOptions) => patchProfile(options.arg.id, options.arg.draft),
    )
