import { Query } from "@nestjs/cqrs"
import type { SignInOptions } from "@modules/domain/signup-access"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ReadSignInOptionsRequest } from "./read-sign-in-options.contracts"

/** Asks which ways of signing in work here. */
export class ReadSignInOptionsQuery extends Query<SignInOptions> {
    constructor(readonly params: PublicExecuteParams<ReadSignInOptionsRequest>) {
        super()
    }
}
