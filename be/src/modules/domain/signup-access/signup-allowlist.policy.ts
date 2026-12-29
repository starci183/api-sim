import { normalizeEmail } from "@modules/integrations/passport"
import type { SignupAccessRules } from "./signup-access.contracts"

/** Whether an address, however it is written, may have an account; without a list every address may. */
export const isAdmitted = ({ allowlist }: Pick<SignupAccessRules, "allowlist">, email: string): boolean =>
    allowlist === null || allowlist.includes(normalizeEmail(email))

/** Whether nobody may make an account: the list stands and is empty. */
export const isClosed = ({ allowlist }: Pick<SignupAccessRules, "allowlist">): boolean => allowlist?.length === 0
