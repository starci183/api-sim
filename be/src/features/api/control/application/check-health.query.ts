import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlViewService } from "@modules/platform/simulation"
import type { CheckHealthRequest } from "./check-health.contracts"

type SimulationHealth = Awaited<ReturnType<ControlViewService["health"]>>

/** Asks whether the simulator answers. */
export class CheckHealthQuery extends Query<SimulationHealth> {
    constructor(readonly params: PublicExecuteParams<CheckHealthRequest>) {
        super()
    }
}
