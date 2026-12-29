import { Controller, Delete, Param } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { AccessKeyRevoked } from "@modules/domain/access-keys"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectCommandBus, type Principal } from "@modules/platform/cqrs"
import { RevokeMcpKeyCommand } from "../../application/revoke-mcp-key.command"
import { ErrorResponse } from "./dto/error.response"
import { McpKeyRevokedResponse } from "./dto/mcp-key.response"

@Controller("mcp-keys")
@ApiDefaultResponse({ type: ErrorResponse })
@ApiBearerAuth()
/** Revokes an access key of the caller. */
export class RevokeMcpKeyController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Revokes one key; another person's key is not found. */
    @Delete(":id")
    @ApiOperation({ operationId: "mcpKeys.revoke" })
    @ApiOkResponse({ type: McpKeyRevokedResponse })
    revoke(@Param("id") id: string, @CurrentPrincipal() principal: Principal): Promise<AccessKeyRevoked> {
        return this.commandBus.execute(new RevokeMcpKeyCommand({ request: { id }, principal }))
    }
}
