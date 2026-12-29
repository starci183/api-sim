import { defineCapabilityModule } from "@starci/nest-kit"
import type { AccessKeysOptions } from "./access-keys.options"

/** The configurable-module base of the access-keys capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<AccessKeysOptions>()
