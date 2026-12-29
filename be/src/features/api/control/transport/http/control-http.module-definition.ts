import { defineConfigurableModule } from "@starci/nest-kit"
import type { ControlHttpOptions } from "./control-http.options"

/** The configurable-module base of the control-http module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<ControlHttpOptions>()
