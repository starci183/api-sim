import { CommandHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlWorldService, InjectControlWorldService } from "@modules/platform/simulation"
import { LoadWorldCommand } from "./load-world.command"

type WorldCheck = Awaited<ReturnType<ControlWorldService["load"]>>

@CommandHandler(LoadWorldCommand)
/** Puts the world of a file in place of this one. */
export class LoadWorldHandler extends ICQRSHandler<LoadWorldCommand, WorldCheck> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlWorldService() private readonly worlds: ControlWorldService,
    ) {
        super(logger)
    }

    protected override process(command: LoadWorldCommand): Promise<WorldCheck> {
        return this.worlds.load(command.params.request.file, command.params.request.isCheck)
    }
}
