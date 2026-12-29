import { defineConfigurableModule } from "@starci/nest-kit"
import type { ControlOptions } from "./control.options"

/** The configurable-module base of the control module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<ControlOptions>()
