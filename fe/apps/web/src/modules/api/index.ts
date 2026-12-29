/** The transport of the web app: the simulator's control API, on this origin. */
export {
    deleteProfile,
    getClock,
    getLog,
    getOrigins,
    getProfiles,
    getVendorView,
    getVendors,
    patchProfile,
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
export type { GraphQLResponse } from "./graphql"
export { getSignInOptions } from "./rest"
export { deleteMcpKey, getMcpKeys, postMcpKey } from "./rest"
