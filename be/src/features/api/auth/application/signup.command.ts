// Managed by @starci/hfs (slot be.feature.auth): starci app check compares this file with its template.
import { Command } from "@nestjs/cqrs"
import type { AccessGrant } from "@modules/integrations/passport"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { SignupData } from "./auth.contracts"

/** Creates a password account and signs the person in; an address that already has an account is refused. */
export class SignupCommand extends Command<AccessGrant> {
    constructor(readonly params: PublicExecuteParams<SignupData>) {
        super()
    }
}
