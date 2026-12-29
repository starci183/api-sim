import useSWR, { type SWRResponse } from "swr"
import { getOrigins } from "@/modules/api"

/** The cache key of this read. */
export const GET_SIM_ORIGINS_SWR_KEY = "GET_SIM_ORIGINS_SWR_KEY"

/** The table of real hosts and their local addresses. */
export const useGetSimOriginsSwr = (): SWRResponse<Readonly<Record<string, string>>, Error> =>
    useSWR<Readonly<Record<string, string>>, Error>(GET_SIM_ORIGINS_SWR_KEY, () => getOrigins())
