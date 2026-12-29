/** The SWR wrappers of the control API. */
export {
    useDeleteSimProfileSwr,
    usePatchSimProfileSwr,
    usePostSimClockSwr,
    usePostSimProfileSwr,
    usePostSimReplaySwr,
    usePostSimResetSwr,
    usePutSimAppSwr,
    usePutSimModeSwr,
    usePutSimRetrySpeedSwr,
} from "./mutations"
export {
    useGetSimClockSwr,
    useGetSimLogLineSwr,
    useGetSimLogSwr,
    useGetSimOriginsSwr,
    useGetSimProfilesSwr,
    useGetSimVendorViewSwr,
    useGetSimVendorsSwr,
    useGetSimViewsSwr,
} from "./queries"
