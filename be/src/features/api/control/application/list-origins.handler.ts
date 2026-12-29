import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectControlViewService, type ControlViewService } from "@modules/platform/simulation"
import { ListOriginsQuery } from "./list-origins.query"

type OriginTable = Awaited<ReturnType<ControlViewService["originTable"]>>

@QueryHandler(ListOriginsQuery)
/** Asks for the origins table. */
export class ListOriginsHandler extends ICQRSHandler<ListOriginsQuery, OriginTable> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlViewService() private readonly view: ControlViewService,
    ) {
        super(logger)
    }

    protected override process(): Promise<OriginTable> {
        return this.view.originTable()
    }
}
