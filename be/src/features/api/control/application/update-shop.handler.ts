import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlShopService, InjectControlShopService } from "@modules/platform/simulation"
import { UpdateShopCommand } from "./update-shop.command"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

@CommandHandler(UpdateShopCommand)
/** Changes a shop. */
export class UpdateShopHandler extends ICQRSHandler<UpdateShopCommand, SimulationShop> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlShopService() private readonly shops: ControlShopService,
    ) {
        super(logger)
    }

    protected override process(command: UpdateShopCommand): Promise<SimulationShop> {
        return this.shops.update(command.params.request.id, command.params.request.input)
    }
}
