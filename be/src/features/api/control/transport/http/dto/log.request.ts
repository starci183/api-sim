import { ApiPropertyOptional } from "@nestjs/swagger"
import { Type } from "class-transformer"
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator"

const KINDS: ReadonlyArray<"api" | "webhook" | "control"> = ["api", "webhook", "control"]
const ID_MAX = 60
const LIMIT_MAX = 2000

/** Which lines of the log. */
export class LogRequest {
    /** One vendor. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly vendor?: string

    /** One kind. */
    @ApiPropertyOptional({ enum: KINDS }) @IsOptional() @IsIn(KINDS) readonly kind?: "api" | "webhook" | "control"

    /** Only lines after this sequence. */
    @ApiPropertyOptional({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    @Max(Number.MAX_SAFE_INTEGER)
    readonly after?: number

    /** At most this many; 100 when absent. */
    @ApiPropertyOptional({ minimum: 1, maximum: LIMIT_MAX })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(LIMIT_MAX)
    readonly limit?: number
}
