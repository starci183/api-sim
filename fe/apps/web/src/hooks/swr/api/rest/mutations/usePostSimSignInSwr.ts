import useSWRMutation, { type SWRMutationResponse } from "swr/mutation"
import { postSignIn } from "@/modules/api"
import type { ConsentAnswer, ConsentVendorId } from "@/modules/types"

/** Which vendor's page is answered, and with what. */
export interface SignInArgument {
    readonly vendor: ConsentVendorId
    readonly body: ConsentAnswer
    /** The shop the permission link named; absent for the first. */
    readonly shop?: string | undefined
}

interface MutationOptions {
    readonly arg: SignInArgument
}

/** The cache key of this write. */
export const POST_SIM_SIGN_IN_SWR_KEY = "POST_SIM_SIGN_IN_SWR_KEY"

/** Answers a permission page; says where the browser goes back to. */
export const usePostSimSignInSwr = (): SWRMutationResponse<string, Error, string, SignInArgument> =>
    useSWRMutation<string, Error, string, SignInArgument>(
        POST_SIM_SIGN_IN_SWR_KEY,
        (_key: string, options: MutationOptions) => postSignIn(options.arg.vendor, options.arg.body, options.arg.shop),
    )
