import { QueryHandler } from "@nestjs/cqrs"
import {
    InjectSignInOptionsService,
    type SignInOptions,
    type SignInOptionsService,
} from "@modules/domain/signup-access"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { ReadSignInOptionsQuery } from "./read-sign-in-options.query"

@QueryHandler(ReadSignInOptionsQuery)
/** Asks which ways of signing in work here. */
export class ReadSignInOptionsHandler extends ICQRSHandler<ReadSignInOptionsQuery, SignInOptions> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectSignInOptionsService() private readonly options: SignInOptionsService,
    ) {
        super(logger)
    }

    protected override process(): Promise<SignInOptions> {
        return this.options.read()
    }
}
