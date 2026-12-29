import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import { AccessKeysService } from "./access-keys.service"

/** Injects the AccessKeysService. Parameter type: AccessKeysService. */
export const InjectAccessKeysService = (): TypedParameterDecorator<AccessKeysService> =>
    injector<AccessKeysService>(AccessKeysService)
