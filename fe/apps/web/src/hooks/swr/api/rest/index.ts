/** The SWR wrappers of the control API. */
export {
    useDeleteSimProfileSwr,
    usePatchSimProfileSwr,
    usePostSimClockSwr,
    usePostSimProfileSwr,
    usePostSimReplaySwr,
    usePostSimResetSwr,
    usePostSimSignInSwr,
    usePutSimAppSwr,
    usePutSimModeSwr,
    usePutSimRetrySpeedSwr,
} from "./mutations"
export {
    useGetSimClockSwr,
    useGetSimConsentSwr,
    useGetSimLogLineSwr,
    useGetSimLogSwr,
    useGetSimOriginsSwr,
    useGetSimProfilesSwr,
    useGetSimVendorViewSwr,
    useGetSimVendorsSwr,
    useGetSimViewsSwr,
} from "./queries"
