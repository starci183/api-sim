/** The SWR wrappers of the control API. */
export {
    useDeleteMcpKeySwr,
    useDeleteSimProfileSwr,
    usePatchSimProfileSwr,
    usePostMcpKeySwr,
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
    useGetMcpKeysSwr,
    useGetSignInOptionsSwr,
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
