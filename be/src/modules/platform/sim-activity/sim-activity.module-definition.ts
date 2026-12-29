import { defineCapabilityModule } from "@starci/nest-kit"
import type { SimActivityOptions } from "./sim-activity.options"

/** The configurable-module base of the sim-activity capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<SimActivityOptions>()
