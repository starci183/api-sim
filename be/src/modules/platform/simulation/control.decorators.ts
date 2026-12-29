import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import { ControlActionService } from "./control-action.service"
import { ControlProfileService } from "./control-profile.service"
import { ControlSetupService } from "./control-setup.service"
import { ControlViewService } from "./control-view.service"

/** Injects the ControlViewService. Parameter type: ControlViewService. */
export const InjectControlViewService = (): TypedParameterDecorator<ControlViewService> =>
    injector<ControlViewService>(ControlViewService)

/** Injects the ControlSetupService. Parameter type: ControlSetupService. */
export const InjectControlSetupService = (): TypedParameterDecorator<ControlSetupService> =>
    injector<ControlSetupService>(ControlSetupService)

/** Injects the ControlActionService. Parameter type: ControlActionService. */
export const InjectControlActionService = (): TypedParameterDecorator<ControlActionService> =>
    injector<ControlActionService>(ControlActionService)

/** Injects the ControlProfileService. Parameter type: ControlProfileService. */
export const InjectControlProfileService = (): TypedParameterDecorator<ControlProfileService> =>
    injector<ControlProfileService>(ControlProfileService)
