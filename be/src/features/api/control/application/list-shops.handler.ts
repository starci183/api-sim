import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlShopService, InjectControlShopService } from "@modules/platform/simulation"
import { ListShopsQuery } from "./list-shops.query"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

@QueryHandler(ListShopsQuery)
/** Asks for the shops. */
export class ListShopsHandler extends ICQRSHandler<ListShopsQuery, ReadonlyArray<SimulationShop>> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlShopService() private readonly shops: ControlShopService,
    ) {
        super(logger)
    }

    protected override process(query: ListShopsQuery): Promise<ReadonlyArray<SimulationShop>> {
        return this.shops.list(query.params.request.caller, query.params.request.only)
    }
}
