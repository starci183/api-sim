import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlShopService, InjectControlShopService } from "@modules/platform/simulation"
import { CreateShopCommand } from "./create-shop.command"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

@CommandHandler(CreateShopCommand)
/** Adds a shop. */
export class CreateShopHandler extends ICQRSHandler<CreateShopCommand, SimulationShop> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlShopService() private readonly shops: ControlShopService,
    ) {
        super(logger)
    }

    protected override process(command: CreateShopCommand): Promise<SimulationShop> {
        return this.shops.create(command.params.request.input, command.params.request.caller)
    }
}
