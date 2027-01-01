import useSWR, { type SWRResponse } from "swr"
import { getViewer } from "@/modules/api"
import type { SimulationViewer } from "@/modules/types"

/** The cache key of this read. */
export const GET_SIM_VIEWER_SWR_KEY = "GET_SIM_VIEWER_SWR_KEY"

/** What the reader may do in this simulator; it changes only with the settings of the server, so no push makes it old. */
export const useGetSimViewerSwr = (isNeeded = true): SWRResponse<SimulationViewer, Error> =>
    useSWR<SimulationViewer, Error>(isNeeded ? GET_SIM_VIEWER_SWR_KEY : null, () => getViewer())
