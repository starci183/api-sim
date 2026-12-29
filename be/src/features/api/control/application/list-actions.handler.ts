import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import {
    InjectControlViewService,
    type ControlViewService,
    type SimulationActionForm,
} from "@modules/platform/simulation"
import { ListActionsQuery } from "./list-actions.query"

@QueryHandler(ListActionsQuery)
/** Asks for the form of every action, from the catalog the MCP tool `list_actions` answers. */
export class ListActionsHandler extends ICQRSHandler<ListActionsQuery, Array<SimulationActionForm>> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlViewService() private readonly view: ControlViewService,
    ) {
        super(logger)
    }

    protected override process(): Promise<Array<SimulationActionForm>> {
        return this.view.forms()
    }
}
