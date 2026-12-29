import { Controller, Get } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiDefaultResponse, ApiExtension, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { Public, PublicReason } from "@modules/domain/identity"
import type { SignInOptions } from "@modules/domain/signup-access"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ReadSignInOptionsQuery } from "../../application/read-sign-in-options.query"
import { ErrorResponse } from "./dto/error.response"
import { SignInOptionsResponse } from "./dto/sign-in-options.response"

@Controller("auth/options")
@ApiDefaultResponse({ type: ErrorResponse })
/** What the sign-in page reads before anyone is signed in: a small public catalog, with no identifier of any client. */
export class ReadSignInOptionsController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Which ways of signing in work here. */
    @Get()
    @ApiOperation({ operationId: "signInOptions.read", security: [] })
    @ApiExtension("x-public-reason", "catalog-read")
    @ApiOkResponse({ type: SignInOptionsResponse })
    @Public({ reason: PublicReason.CatalogRead })
    read(): Promise<SignInOptions> {
        return this.queryBus.execute(new ReadSignInOptionsQuery({ request: {} }))
    }
}
