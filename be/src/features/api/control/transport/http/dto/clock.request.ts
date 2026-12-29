import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsBoolean, IsInt, IsOptional, Max, Min } from "class-validator"

const FORWARD_MAX_MS = 31_622_400_000

/** A move of the clock: one of the two fields. */
export class ClockRequest {
    /** Move forward by this much. */
    @ApiPropertyOptional({ minimum: 0, maximum: FORWARD_MAX_MS })
    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(FORWARD_MAX_MS)
    readonly forwardMs?: number

    /** Back to the real time. */
    @ApiPropertyOptional() @IsOptional() @IsBoolean() readonly reset?: boolean
}
