import { defineConfigurableModule } from "@starci/nest-kit"
import type { SignInOptionsHttpOptions } from "./sign-in-options-http.options"

/** The configurable-module base of the sign-in-options-http module. */
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE } =
    defineConfigurableModule<SignInOptionsHttpOptions>()
