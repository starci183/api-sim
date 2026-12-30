import { defineConfigurableModule } from "@starci/nest-kit"
import type { SignInOptionsOptions } from "./sign-in-options.options"

/** The configurable-module base of the sign-in-options module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<SignInOptionsOptions>()
