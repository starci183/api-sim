import { Injectable } from "@nestjs/common"
import type { CredentialAuthenticator, CredentialMetadata, CredentialPrincipal } from "@modules/domain/identity"
import {
    ApiKeyVerifier,
    InjectPassportAccounts,
    PassportError,
    PassportErrorCode,
    type AccountDirectory,
} from "@modules/integrations/passport"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import type { AccessKeyScope } from "./access-keys.contracts"
import { ACCESS_KEY_PREFIX, AccessKeysService } from "./access-keys.service"

const refused = (): PassportError => new PassportError({ code: PassportErrorCode.ApiKeyRejected })

@Injectable()
/** The app's `CredentialAuthenticator` for `@Credential({ kind: "api-key" })`: a person's access key, of an account that still stands. */
export class AccessKeyAuthenticatorService implements CredentialAuthenticator {
    private readonly verifier: ApiKeyVerifier<AccessKeyScope>

    constructor(
        private readonly keys: AccessKeysService,
        @InjectPassportAccounts() private readonly accounts: AccountDirectory,
        @InjectClock() clock: Clock,
        @InjectLogger() logger: Logger,
    ) {
        this.verifier = new ApiKeyVerifier<AccessKeyScope>({
            store: { findApiKey: (keyId) => keys.record(keyId) },
            prefix: ACCESS_KEY_PREFIX,
            clock,
            logger,
        })
    }

    /** The principal of the key in the `Authorization` header, or `PASSPORT_API_KEY_REJECTED`. */
    async authenticate(metadata: CredentialMetadata, authorization: string): Promise<CredentialPrincipal> {
        if (metadata.kind !== "api-key") throw refused()
        const { keyId, scope } = await this.verifier.authenticate({ authorization })
        const account = await this.accounts.find(scope.userId)
        if (account === undefined || account.disabled) throw refused()
        await this.keys.used(keyId)
        // A principal wants a workspace; api-sim has none, so the owner's user id stands there.
        return { kind: "api-key", subject: keyId, workspaceId: scope.userId }
    }
}
