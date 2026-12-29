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
export { getConsentState, postSignIn } from "./sim/consent"
/** The access keys of the MCP door. */
export { deleteMcpKey, getMcpKeys, postMcpKey } from "./mcp-keys/operations"
