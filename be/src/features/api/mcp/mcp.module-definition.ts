import { defineConfigurableModule } from "@starci/nest-kit"
import type { McpOptions } from "./mcp.options"

/** The configurable-module base of the mcp module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } = defineConfigurableModule<McpOptions>()
