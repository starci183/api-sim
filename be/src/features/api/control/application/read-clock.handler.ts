import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlSetupService, InjectControlSetupService } from "@modules/platform/simulation"
import { ReadClockQuery } from "./read-clock.query"

type ClockView = Awaited<ReturnType<ControlSetupService["move"]>>

@QueryHandler(ReadClockQuery)
/** Asks for the simulated time. */
export class ReadClockHandler extends ICQRSHandler<ReadClockQuery, ClockView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlSetupService() private readonly setup: ControlSetupService,
    ) {
        super(logger)
    }

    protected override process(): Promise<ClockView> {
        return this.setup.time()
    }
}
