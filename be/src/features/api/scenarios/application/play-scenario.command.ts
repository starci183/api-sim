import { Command } from "@nestjs/cqrs"
import type { ScenarioRunView, ScenarioStart } from "@modules/domain/scenarios"
import type { PublicExecuteParams } from "@modules/platform/cqrs"

/** Plays a story at a shop. */
export class PlayScenarioCommand extends Command<ScenarioRunView> {
    constructor(readonly params: PublicExecuteParams<ScenarioStart>) {
        super()
    }
}
