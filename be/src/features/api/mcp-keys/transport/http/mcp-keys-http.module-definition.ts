import { defineConfigurableModule } from "@starci/nest-kit"
import type { McpKeysHttpOptions } from "./mcp-keys-http.options"

/** The configurable-module base of the mcp-keys-http module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<McpKeysHttpOptions>()
