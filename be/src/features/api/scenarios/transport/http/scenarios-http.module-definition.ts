import { defineConfigurableModule } from "@starci/nest-kit"
import type { ScenariosHttpOptions } from "./scenarios-http.options"

/** The configurable-module base of the scenarios HTTP module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<ScenariosHttpOptions>()
