import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectControlViewService, type ControlViewService } from "@modules/platform/simulation"
import { ReadLogQuery } from "./read-log.query"

type LogPage = Awaited<ReturnType<ControlViewService["lines"]>>

@QueryHandler(ReadLogQuery)
/** Asks for lines of the log. */
export class ReadLogHandler extends ICQRSHandler<ReadLogQuery, LogPage> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlViewService() private readonly view: ControlViewService,
    ) {
        super(logger)
    }

    protected override process(query: ReadLogQuery): Promise<LogPage> {
        return this.view.lines(query.params.request.filter)
    }
}
