import { Injectable } from "@nestjs/common"
import type { AuthAuthenticator, AuthSubject, GoogleProfile } from "@modules/integrations/passport"
import { IdentityAuthenticatorService } from "./authenticator.service"
import { InjectExternalAdmission, type ExternalAdmission } from "./external-admission.port"

type ProviderProfile = Parameters<IdentityAuthenticatorService["signInWithProvider"]>[0]

@Injectable()
/** The authenticator the passport strategies call: the sign-in decisions of identity, with the admission asked before an external sign-in. */
export class IdentityAdmittingAuthenticatorService implements AuthAuthenticator {
    constructor(
        private readonly authenticator: IdentityAuthenticatorService,
        @InjectExternalAdmission() private readonly admission: ExternalAdmission,
    ) {}

    /** Verifies an email and a password; no admission, since the account exists already. */
    verifyPassword(email: string, password: string): Promise<AuthSubject> {
        return this.authenticator.verifyPassword(email, password)
    }

    /** Signs in with Google when the address may come in. */
    async signInWithGoogle(profile: GoogleProfile): Promise<AuthSubject> {
        this.admission.admit(profile)
        return await this.authenticator.signInWithGoogle(profile)
    }

    /** Signs in with another provider when the address may come in. */
    async signInWithProvider(profile: ProviderProfile): Promise<AuthSubject> {
        this.admission.admit(profile)
        return await this.authenticator.signInWithProvider(profile)
    }
}
