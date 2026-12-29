import type { Type } from "@nestjs/common"
import type { VerifyAccessToken } from "@modules/integrations/passport"
import type { AccountCredentials } from "./account-credentials.port"
import type { CredentialAuthenticator } from "./credential.contracts"
import type { ExternalAdmission } from "./external-admission.port"

/** The identity capability's credential and session verification options. */
export interface IdentityOptions {
    /** What ends the other credentials of an account whose address its owner has just proved with Google or GitHub. */
    readonly accountCredentials: Type<AccountCredentials>
    /** The app-owned authenticator of alternate credentials; a credential door fails closed while it is absent. */
    readonly credentialAuthenticator?: Type<CredentialAuthenticator>
    /** Who may come in through Google or another sign-in provider. */
    readonly externalAdmission: Type<ExternalAdmission>
    /** Cryptographically verifies one of the app's own access tokens before it can become a principal. */
    readonly verifyAccessToken: VerifyAccessToken
}
