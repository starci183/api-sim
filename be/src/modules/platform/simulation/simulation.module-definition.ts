import { defineCapabilityModule } from "@starci/nest-kit"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"

/** The configurable-module base of the simulation capability; `isGlobal` is decided by the app root. */
export const { ConfigurableModuleClass, OPTIONS_TYPE } = defineCapabilityModule<SimulationOptions>({
    optionsInjectionToken: SIMULATION_OPTIONS,
})
