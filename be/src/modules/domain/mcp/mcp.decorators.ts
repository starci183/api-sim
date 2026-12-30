import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import { McpService } from "./mcp.service"

/** Injects the McpService. Parameter type: McpService. */
export const InjectMcpService = (): TypedParameterDecorator<McpService> => injector<McpService>(McpService)
