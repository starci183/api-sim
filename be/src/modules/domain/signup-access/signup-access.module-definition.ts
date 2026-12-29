import { defineCapabilityModule } from "@starci/nest-kit"
import type { SignupAccessOptions } from "./signup-access.options"

/** The configurable-module base of the sign-up access capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<SignupAccessOptions>()
