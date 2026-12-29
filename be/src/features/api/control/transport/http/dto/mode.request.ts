import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"
import { IsIn, IsInt, IsOptional, Max, Min } from "class-validator"
import type { SimulationErrorKind, SimulationMode } from "@modules/platform/simulation"

const MODES: ReadonlyArray<SimulationMode> = ["normal", "duplicate", "slow", "error", "expired"]
const KINDS: ReadonlyArray<SimulationErrorKind> = ["before", "after"]
const TIMES_MAX = 1000

/** A mode to set. */
export class ModeRequest {
    /** The mode. */
    @ApiProperty({ enum: MODES }) @IsIn(MODES) readonly mode!: SimulationMode

    /** How many uses; absent keeps it until changed. */
    @ApiPropertyOptional({ minimum: 1, maximum: TIMES_MAX })
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(TIMES_MAX)
    readonly times?: number

    /** Whether an error comes before or after the work. */
    @ApiPropertyOptional({ enum: KINDS }) @IsOptional() @IsIn(KINDS) readonly errorKind?: SimulationErrorKind
}
