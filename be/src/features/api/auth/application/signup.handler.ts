// Managed by @starci/hfs (slot be.feature.auth): starci app check compares this file with its template.
import { CommandHandler } from "@nestjs/cqrs"
import { IdentitySignUpService } from "@modules/domain/identity"
import type { AccessGrant } from "@modules/integrations/passport"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { SignupCommand } from "./signup.command"

@CommandHandler(SignupCommand)
/** Creates a password account and signs the person in; an address that already has an account is refused. */
export class SignupHandler extends ICQRSHandler<SignupCommand, AccessGrant> {
    constructor(
        @InjectLogger() logger: Logger,
        private readonly signUp: IdentitySignUpService,
    ) {
        super(logger)
    }

    protected override process(command: SignupCommand): Promise<AccessGrant> {
        return this.signUp.signup(command.params.request.exchange, command.params.request)
    }
}
