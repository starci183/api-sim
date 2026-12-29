import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { SimulationOptions } from "./simulation.options"

/** Token of the simulation options. */
export const SIMULATION_OPTIONS: unique symbol = Symbol("platform.simulation.options")

/** Injects the options of the simulation capability. Parameter type: SimulationOptions. */
export const InjectSimulationOptions = (): TypedParameterDecorator<SimulationOptions> =>
    injector<SimulationOptions>(SIMULATION_OPTIONS)
