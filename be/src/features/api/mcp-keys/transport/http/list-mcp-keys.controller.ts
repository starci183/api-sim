import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import type { AccessKeyPage } from "@modules/domain/access-keys"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectQueryBus, type Principal } from "@modules/platform/cqrs"
import { ListMcpKeysQuery } from "../../application/list-mcp-keys.query"
import { ErrorResponse } from "./dto/error.response"
import { McpKeyPageRequest } from "./dto/list-mcp-keys.request"
import { McpKeyPageResponse } from "./dto/mcp-key.response"

@Controller("mcp-keys")
@ApiDefaultResponse({ type: ErrorResponse })
@ApiBearerAuth()
/** The caller's access keys. */
export class ListMcpKeysController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Lists the caller's keys, the newest first. */
    @Get()
    @ApiOperation({ operationId: "mcpKeys.list" })
    @ApiOkResponse({ type: McpKeyPageResponse })
    list(@Query() query: McpKeyPageRequest, @CurrentPrincipal() principal: Principal): Promise<AccessKeyPage> {
        return this.queryBus.execute(new ListMcpKeysQuery({ request: { page: query }, principal }))
    }
}
