import { defineCapabilityModule } from "@starci/nest-kit"
import type { ScenariosOptions } from "./scenarios.options"

/** The configurable-module base of the scenarios capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<ScenariosOptions>()
