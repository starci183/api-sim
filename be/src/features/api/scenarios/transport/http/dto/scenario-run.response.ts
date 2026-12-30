import { ApiProperty } from "@nestjs/swagger"
import type { ScenarioOutcome, ScenarioRunView, ScenarioSpeed } from "@modules/domain/scenarios"

const RUN_STAGES: ReadonlyArray<ScenarioRunView["stage"]> = ["playing", "finished", "stopped", "failed"]
const STEP_STAGES: ReadonlyArray<ScenarioOutcome["stage"]> = ["waiting", "running", "done", "missed", "unconnected"]
const REASONS: ReadonlyArray<NonNullable<ScenarioOutcome["reason"]>> = [
    "no-answer",
    "app-error",
    "no-failure",
    "not-sent",
    "nothing-there",
    "refused",
    "sample",
]

/** A transfer the customer makes. */
export class ScenarioPaymentResponse {
    /** Whole dong. */
    @ApiProperty() readonly amount!: number
    /** The text of the transfer. */
    @ApiProperty() readonly content!: string
}

/** What came of one step. */
export class ScenarioOutcomeResponse {
    /** `missed`: the app did not do what was expected in time. `unconnected`: no app is there. */
    @ApiProperty({ enum: STEP_STAGES }) readonly stage!: ScenarioOutcome["stage"]
    /** How long it took, in real milliseconds; null until it is over, and when there is nothing to tell. */
    @ApiProperty({ type: Number, nullable: true }) readonly durationMs!: number | null
    /** The HTTP status the app answered a webhook with. */
    @ApiProperty({ type: Number, nullable: true }) readonly status!: number | null
    /** What stands behind the stage. `refused` ends the story; `sample`: the simulator answered in the app's place. */
    @ApiProperty({ type: String, enum: REASONS, nullable: true }) readonly reason!: ScenarioOutcome["reason"]
    /** The transfer the step is, told some seconds before it is made; null at any other step. */
    @ApiProperty({ type: ScenarioPaymentResponse, nullable: true }) readonly payment!: ScenarioPaymentResponse | null
}

/** One playing of a story. */
export class ScenarioRunResponse {
    /** The id of the run. */
    @ApiProperty() readonly id!: string
    /** The story. */
    @ApiProperty() readonly scenario!: string
    /** The vendor id of the story, or `across`. */
    @ApiProperty() readonly vendor!: string
    /** The shop it plays at. */
    @ApiProperty() readonly shop!: string
    /** Who plays the customer. */
    @ApiProperty() readonly profile!: string
    /** 1 or 3. */
    @ApiProperty({ type: Number, enum: [1, 3] }) readonly speed!: ScenarioSpeed
    /** `failed`: a step could not be done, and the story ended there. */
    @ApiProperty({ enum: RUN_STAGES }) readonly stage!: ScenarioRunView["stage"]
    /** The real ISO instant it began. */
    @ApiProperty() readonly startedAt!: string
    /** Every step of the story, in its order. */
    @ApiProperty({ type: [ScenarioOutcomeResponse] }) readonly steps!: ReadonlyArray<ScenarioOutcomeResponse>
}
