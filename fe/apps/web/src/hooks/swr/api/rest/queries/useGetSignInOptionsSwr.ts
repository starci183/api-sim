import useSWR, { type SWRResponse } from "swr"
import { getSignInOptions } from "@/modules/api"
import type { SignInOptions } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIGN_IN_OPTIONS_SWR_KEY = "GET_SIGN_IN_OPTIONS_SWR_KEY"

/** The ways into the tool the server offers now. */
export const useGetSignInOptionsSwr = (): SWRResponse<SignInOptions, Error> =>
    useSWR<SignInOptions, Error>(GET_SIGN_IN_OPTIONS_SWR_KEY, () => getSignInOptions())
