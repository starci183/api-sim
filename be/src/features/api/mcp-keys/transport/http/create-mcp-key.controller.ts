import { Body, Controller, HttpCode, Post } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { CreatedAccessKey } from "@modules/domain/access-keys"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectCommandBus, type Principal } from "@modules/platform/cqrs"
import { CreateMcpKeyCommand } from "../../application/create-mcp-key.command"
import { NewMcpKeyRequest } from "./dto/create-mcp-key.request"
import { ErrorResponse } from "./dto/error.response"
import { CreatedMcpKeyResponse } from "./dto/mcp-key.response"

@Controller("mcp-keys")
@ApiDefaultResponse({ type: ErrorResponse })
@ApiBearerAuth()
/** Makes an access key. */
export class CreateMcpKeyController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Makes a key and answers its text once. */
    @Post()
    @HttpCode(200)
    @ApiOperation({ operationId: "mcpKeys.create" })
    @ApiOkResponse({ type: CreatedMcpKeyResponse })
    create(@Body() body: NewMcpKeyRequest, @CurrentPrincipal() principal: Principal): Promise<CreatedAccessKey> {
        return this.commandBus.execute(new CreateMcpKeyCommand({ request: { name: body.name }, principal }))
    }
}
