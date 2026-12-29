import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    type ControlViewService,
    type SimulationVendorView,
    InjectControlViewService,
} from "@modules/platform/simulation"
import { ReadVendorQuery } from "./read-vendor.query"

@QueryHandler(ReadVendorQuery)
/** Asks for everything about one vendor. */
export class ReadVendorHandler extends ICQRSHandler<ReadVendorQuery, SimulationVendorView> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlViewService() private readonly view: ControlViewService,
    ) {
        super(logger)
    }

    protected override process(query: ReadVendorQuery): Promise<SimulationVendorView> {
        return this.view.vendor(query.params.request.vendor, query.params.request.choice)
    }
}
