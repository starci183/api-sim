import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectControlAccessService, type ControlAccessService, type ControlViewer } from "@modules/platform/simulation"
import { ReadViewerQuery } from "./read-viewer.query"

@QueryHandler(ReadViewerQuery)
/** Asks what the caller may do here. */
export class ReadViewerHandler extends ICQRSHandler<ReadViewerQuery, ControlViewer> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlAccessService() private readonly access: ControlAccessService,
    ) {
        super(logger)
    }

    protected override process(query: ReadViewerQuery): Promise<ControlViewer> {
        return this.access.viewer(query.params.request.caller)
    }
}
