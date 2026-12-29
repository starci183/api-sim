import { Injectable } from "@nestjs/common"
import type { ExternalAdmission } from "@modules/domain/identity"
import type { GoogleProfile } from "@modules/integrations/passport"
import { SignupAccessError, SignupAccessErrorCode } from "./errors/signup-access.error"
import { InjectSignupAccessRules } from "./signup-access.decorators"
import type { SignupAccessRules } from "./signup-access.contracts"
import { isAdmitted } from "./signup-allowlist.policy"

@Injectable()
/** The list of who may sign up, held against the address Google or another provider names: a first sign-in there makes an account too. */
export class SignupAdmissionService implements ExternalAdmission {
    constructor(@InjectSignupAccessRules() private readonly rules: SignupAccessRules) {}

    /** Refuses a profile whose address is not listed; one without an address is left to identity, which refuses it. */
    admit({ email }: GoogleProfile): void {
        if (email !== null && !isAdmitted(this.rules, email))
            throw new SignupAccessError({ code: SignupAccessErrorCode.Closed })
    }
}
