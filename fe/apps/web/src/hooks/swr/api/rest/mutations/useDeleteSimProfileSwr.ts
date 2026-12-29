import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { deleteProfile } from "@/modules/api"

interface MutationOptions {
    readonly arg: string
}

/** The cache key of this write. */
export const DELETE_SIM_PROFILE_SWR_KEY = "DELETE_SIM_PROFILE_SWR_KEY"

/** Deletes a profile. */
export const useDeleteSimProfileSwr = (): SWRMutationResponse<unknown, Error, string, string> =>
    useSWRMutation<unknown, Error, string, string>(
        DELETE_SIM_PROFILE_SWR_KEY,
        (_key: string, options: MutationOptions) => deleteProfile(options.arg),
    )
