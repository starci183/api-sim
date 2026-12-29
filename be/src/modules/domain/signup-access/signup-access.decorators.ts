import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { SignupAccessRules } from "./signup-access.contracts"

/** Token of the rules of who may create an account. */
export const SIGNUP_ACCESS_RULES: unique symbol = Symbol("domain.signup-access.rules")

/** Injects who may create an account. Parameter type: SignupAccessRules. */
export const InjectSignupAccessRules = (): TypedParameterDecorator<SignupAccessRules> =>
    injector<SignupAccessRules>(SIGNUP_ACCESS_RULES)
