import { defineConfigurableModule } from "@starci/nest-kit"
import type { McpKeysOptions } from "./mcp-keys.options"

/** The configurable-module base of the mcp-keys module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<McpKeysOptions>()
