import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlShopService, type Done, InjectControlShopService } from "@modules/platform/simulation"
import { DeleteShopCommand } from "./delete-shop.command"

@CommandHandler(DeleteShopCommand)
/** Removes a shop. */
export class DeleteShopHandler extends ICQRSHandler<DeleteShopCommand, Done> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlShopService() private readonly shops: ControlShopService,
    ) {
        super(logger)
    }

    protected override process(command: DeleteShopCommand): Promise<Done> {
        return this.shops.remove(command.params.request.id)
    }
}
