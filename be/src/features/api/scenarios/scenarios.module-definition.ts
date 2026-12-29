import { defineConfigurableModule } from "@starci/nest-kit"
import type { ScenariosFeatureOptions } from "./scenarios.options"

/** The configurable-module base of the scenarios module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<ScenariosFeatureOptions>()
