import { defineConfigurableModule } from "@starci/nest-kit"
import type { McpHttpOptions } from "./mcp-http.options"

/** The configurable-module base of the mcp-http module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<McpHttpOptions>()
