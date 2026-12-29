import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { ControlActionService } from "./control-action.service"
import type { ControlProfileService } from "./control-profile.service"
import type { ControlSetupService } from "./control-setup.service"
import type { ControlViewService } from "./control-view.service"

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
