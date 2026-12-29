import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    type ControlActionService,
    type SimulationDelivery,
    InjectControlActionService,
} from "@modules/platform/simulation"
import { ReplayDeliveryCommand } from "./replay-delivery.command"

@CommandHandler(ReplayDeliveryCommand)
/** Sends a webhook again. */
export class ReplayDeliveryHandler extends ICQRSHandler<ReplayDeliveryCommand, SimulationDelivery> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlActionService() private readonly actions: ControlActionService,
    ) {
        super(logger)
    }

    protected override process(command: ReplayDeliveryCommand): Promise<SimulationDelivery> {
        return this.actions.replay(command.params.request.id)
    }
}
