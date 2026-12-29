import { defineConfigurableModule } from "@starci/nest-kit"
import type { SimActivitySseOptions } from "./sim-activity-sse.options"

/** The configurable-module base of the sim-activity-sse module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<SimActivitySseOptions>()
