import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ClockView } from "@modules/platform/simulation"
import type { ReadClockRequest } from "./read-clock.contracts"

/** Asks for the simulated time. */
export class ReadClockQuery extends Query<ClockView> {
    constructor(readonly params: PublicExecuteParams<ReadClockRequest>) {
        super()
    }
}
