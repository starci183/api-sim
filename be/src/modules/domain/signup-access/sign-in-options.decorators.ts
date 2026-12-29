import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import { SignInOptionsService } from "./sign-in-options.service"

/** Injects the SignInOptionsService. Parameter type: SignInOptionsService. */
export const InjectSignInOptionsService = (): TypedParameterDecorator<SignInOptionsService> =>
    injector<SignInOptionsService>(SignInOptionsService)
