import { ApiProperty } from "@nestjs/swagger"
import { IsIn } from "class-validator"
import type { SimulationRetrySpeed } from "@modules/platform/simulation"

const SPEEDS: ReadonlyArray<SimulationRetrySpeed> = ["real", "fast"]

/** A retry speed to set. */
export class RetrySpeedRequest {
    /** The speed. */
    @ApiProperty({ enum: SPEEDS }) @IsIn(SPEEDS) readonly speed!: SimulationRetrySpeed
}
