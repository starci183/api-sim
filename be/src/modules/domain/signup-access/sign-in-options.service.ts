import { Injectable } from "@nestjs/common"
import { InjectSignupAccessRules } from "./signup-access.decorators"
import type { SignInOptions, SignupAccessRules } from "./signup-access.contracts"
import { isClosed } from "./signup-allowlist.policy"

/** The mode an allowlist stands for: none leaves sign-up open, an empty one closes it. */
const modeOf = (allowlist: ReadonlyArray<string> | null) => {
    if (allowlist === null) return "open"
    return allowlist.length === 0 ? "closed" : "allowlist"
}

@Injectable()
/** What a person not yet signed in may know about signing in. */
export class SignInOptionsService {
    constructor(@InjectSignupAccessRules() private readonly rules: SignupAccessRules) {}

    /** Whether Google sign-in works (never while sign-up is closed) and who may sign up; no identifier and nothing else of the configuration. */
    read(): Promise<SignInOptions> {
        return Promise.resolve({
            google: this.rules.google && !isClosed(this.rules),
            signup: modeOf(this.rules.allowlist),
        })
    }
}
