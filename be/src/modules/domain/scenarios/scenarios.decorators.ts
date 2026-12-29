import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { ScenariosService } from "./scenarios.service"

/** Token of the ScenariosService, exported so a spec can provide it. */
export const SCENARIOS: unique symbol = Symbol("domain.scenarios.service")

/** Injects the ScenariosService. Parameter type: ScenariosService. */
export const InjectScenariosService = (): TypedParameterDecorator<ScenariosService> =>
    injector<ScenariosService>(SCENARIOS)
