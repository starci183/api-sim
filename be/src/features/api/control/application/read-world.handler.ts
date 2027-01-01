import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlWorldService, InjectControlWorldService } from "@modules/platform/simulation"
import { ReadWorldQuery } from "./read-world.query"

type WorldFile = Awaited<ReturnType<ControlWorldService["file"]>>

@QueryHandler(ReadWorldQuery)
/** Asks for the world as a file. */
export class ReadWorldHandler extends ICQRSHandler<ReadWorldQuery, WorldFile> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlWorldService() private readonly worlds: ControlWorldService,
    ) {
        super(logger)
    }

    protected override process(query: ReadWorldQuery): Promise<WorldFile> {
        return this.worlds.file(query.params.request.caller, query.params.request.hasKeys)
    }
}
