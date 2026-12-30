import { defineCapabilityModule } from "@starci/nest-kit"
import type { RealtimeConfig } from "./realtime.options"

/** The configurable-module base of the realtime capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<RealtimeConfig>()
