/** The control API's operations. */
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
    putApp,
    putMode,
    putRetrySpeed,
    readLogPage,
} from "./sim/operations"
export { getActions, postAction } from "./sim/actions"
export { getConsentState, postSignIn } from "./sim/consent"
/** The ways into the tool. */
export { getSignInOptions } from "./auth/operations"
/** The access keys of the MCP door. */
export { deleteMcpKey, getMcpKeys, postMcpKey } from "./mcp-keys/operations"
/** The shops. */
export { getShops } from "./sim/shops"
