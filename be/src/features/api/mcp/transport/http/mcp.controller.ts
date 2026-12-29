import { All, Controller, Req, Res } from "@nestjs/common"
import type { CommandBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiExcludeController } from "@nestjs/swagger"
import type { Request, Response } from "express"
import { Credential } from "@modules/domain/identity"
import { InjectCommandBus } from "@modules/platform/cqrs"
import { ControlApi } from "@modules/platform/simulation"
import { ServeMcpCommand } from "../../application/serve-mcp.command"
import { toMcpRequest } from "./mcp.mapper"

@ApiExcludeController()
@Controller("mcp")
@ControlApi()
@Credential({ kind: "api-key" })
@ApiBearerAuth()
/**
 * The MCP server of the app, streamable HTTP with no session and JSON answers. It speaks JSON-RPC, not the REST contract, so
 * the OpenAPI document leaves it out; its contract is `contracts/api/api-sim@1.tools.json`. An access key opens it, and the
 * checks of the control API on `Origin` and `Host` stand in front of it, so no page of another site reaches it. The default
 * rate limit of an address fits a machine caller.
 */
export class McpController {
    constructor(@InjectCommandBus() private readonly commandBus: CommandBus) {}

    /** Answers `POST`; every other method is refused with 405. */
    @All()
    serve(@Req() request: Request, @Res() response: Response): Promise<void> {
        return this.commandBus.execute(new ServeMcpCommand({ request: toMcpRequest(request, response) }))
    }
}
