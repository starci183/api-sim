/** The transport of the web app: the simulator's control API, on this origin. */
export {
    deleteProfile,
    getActions,
    getClock,
    getLog,
    getOrigins,
    getProfiles,
    getShops,
    getMetaPhoneView,
    getVendorView,
    getVendors,
    patchProfile,
    postAction,
    postClock,
    postProfile,
    postReplay,
    postReset,
    postSignIn,
    getConsentState,
    putApp,
    putMode,
    putRetrySpeed,
    readLogPage,
} from "./rest"
export type { GraphQLFailure, GraphQLResponse } from "./graphql"
export { deleteMcpKey, getMcpKeys, getSignInOptions, postMcpKey } from "./rest"
