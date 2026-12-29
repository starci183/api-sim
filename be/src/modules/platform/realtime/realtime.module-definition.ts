import { defineCapabilityModule } from "@starci/nest-kit"
import type { RealtimeOptions } from "./realtime.options"

/** The configurable-module base of the realtime capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<RealtimeOptions>()
