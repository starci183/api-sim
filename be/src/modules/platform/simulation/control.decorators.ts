import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { ControlAccessService } from "./control-access.service"
import type { ControlActionService } from "./control-action.service"
import type { ControlProfileService } from "./control-profile.service"
import type { ControlSetupService } from "./control-setup.service"
import type { ControlShopService } from "./control-shop.service"
import type { ControlViewService } from "./control-view.service"
import type { ControlWorldService } from "./control-world.service"

/** Token of the ControlAccessService, exported so a spec can provide it. */
export const CONTROL_ACCESS: unique symbol = Symbol("platform.simulation.control-access")

/** Injects the ControlAccessService. Parameter type: ControlAccessService. */
export const InjectControlAccessService = (): TypedParameterDecorator<ControlAccessService> =>
    injector<ControlAccessService>(CONTROL_ACCESS)

/** Token of the ControlShopService, exported so a spec can provide it. */
export const CONTROL_SHOP: unique symbol = Symbol("platform.simulation.control-shop")

/** Injects the ControlShopService. Parameter type: ControlShopService. */
export const InjectControlShopService = (): TypedParameterDecorator<ControlShopService> =>
    injector<ControlShopService>(CONTROL_SHOP)

/** Token of the ControlWorldService, exported so a spec can provide it. */
export const CONTROL_WORLD: unique symbol = Symbol("platform.simulation.control-world")

/** Injects the ControlWorldService. Parameter type: ControlWorldService. */
export const InjectControlWorldService = (): TypedParameterDecorator<ControlWorldService> =>
    injector<ControlWorldService>(CONTROL_WORLD)

/** Token of the ControlViewService, exported so a spec can provide it. */
export const CONTROL_VIEW: unique symbol = Symbol("platform.simulation.control-view")

/** Injects the ControlViewService. Parameter type: ControlViewService. */
export const InjectControlViewService = (): TypedParameterDecorator<ControlViewService> =>
    injector<ControlViewService>(CONTROL_VIEW)

/** Token of the ControlSetupService, exported so a spec can provide it. */
export const CONTROL_SETUP: unique symbol = Symbol("platform.simulation.control-setup")

/** Injects the ControlSetupService. Parameter type: ControlSetupService. */
export const InjectControlSetupService = (): TypedParameterDecorator<ControlSetupService> =>
    injector<ControlSetupService>(CONTROL_SETUP)

/** Token of the ControlActionService, exported so a spec can provide it. */
export const CONTROL_ACTION: unique symbol = Symbol("platform.simulation.control-action")

/** Injects the ControlActionService. Parameter type: ControlActionService. */
export const InjectControlActionService = (): TypedParameterDecorator<ControlActionService> =>
    injector<ControlActionService>(CONTROL_ACTION)

/** Token of the ControlProfileService, exported so a spec can provide it. */
export const CONTROL_PROFILE: unique symbol = Symbol("platform.simulation.control-profile")

/** Injects the ControlProfileService. Parameter type: ControlProfileService. */
export const InjectControlProfileService = (): TypedParameterDecorator<ControlProfileService> =>
    injector<ControlProfileService>(CONTROL_PROFILE)
