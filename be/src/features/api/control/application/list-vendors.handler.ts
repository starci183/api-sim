import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectControlViewService, type ControlViewService } from "@modules/platform/simulation"
import { ListVendorsQuery } from "./list-vendors.query"

type VendorSummary = Awaited<ReturnType<ControlViewService["vendors"]>>[number]

@QueryHandler(ListVendorsQuery)
/** Asks for every vendor in short. */
export class ListVendorsHandler extends ICQRSHandler<ListVendorsQuery, Array<VendorSummary>> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlViewService() private readonly view: ControlViewService,
    ) {
        super(logger)
    }

    protected override process(query: ListVendorsQuery): Promise<Array<VendorSummary>> {
        return this.view.vendors(query.params.request.shop)
    }
}
