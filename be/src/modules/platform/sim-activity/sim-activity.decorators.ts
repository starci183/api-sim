import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { SimActivityService } from "./sim-activity.service"

/** Token of the publisher. */
export const SIM_ACTIVITY: unique symbol = Symbol("platform.sim-activity")

/** Injects the publisher. Parameter type: SimActivityService. */
export const InjectSimActivity = (): TypedParameterDecorator<SimActivityService> =>
    injector<SimActivityService>(SIM_ACTIVITY)
