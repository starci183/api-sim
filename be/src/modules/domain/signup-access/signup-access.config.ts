import type { EnvSource } from "@modules/platform/config"
import { normalizeEmail } from "@modules/integrations/passport"
import type { SignupAccessOptions } from "./signup-access.options"

/** The value of `AUTH_SIGNUP_ALLOWED` that closes sign-up. */
const NOBODY = "none"

/**
 * Reads `AUTH_SIGNUP_ALLOWED`: not declared (or empty) leaves sign-up open, `none` closes it, anything else is the
 * comma-separated list of the addresses that may sign up.
 */
export const parseSignupAccessConfig = (env: EnvSource): SignupAccessOptions => {
    const value = env.optional("AUTH_SIGNUP_ALLOWED")?.trim()
    if (value === undefined || value === "") return {}
    if (value === NOBODY) return { allowlist: [] }
    return {
        allowlist: value
            .split(",")
            .map((address) => normalizeEmail(address))
            .filter((address) => address !== ""),
    }
}
