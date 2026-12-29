import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import { SimulationStoreService } from "@modules/platform/simulation"
import type { ScenarioBook } from "./scenarios.contracts"

/** Token of the stories, one book for each vendor. */
export const SCENARIO_BOOKS: unique symbol = Symbol("domain.scenarios.books")

/** Injects the stories. Parameter type: ReadonlyArray of ScenarioBook. */
export const InjectScenarioBooks = (): TypedParameterDecorator<ReadonlyArray<ScenarioBook>> =>
    injector<ReadonlyArray<ScenarioBook>>(SCENARIO_BOOKS)

/** Injects the data of the simulator, which a story only reads. Parameter type: SimulationStoreService. */
export const InjectSimulationData = (): TypedParameterDecorator<SimulationStoreService> =>
    injector<SimulationStoreService>(SimulationStoreService)
