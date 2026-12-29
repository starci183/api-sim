import { ApiPropertyOptional } from "@nestjs/swagger"
import { Type } from "class-transformer"
import { IsInt, IsISO8601, IsOptional, Max, MaxLength, Min } from "class-validator"

const CURSOR_MAX = 40
const LIMIT_MAX = 100

/** Which page of the keys. */
export class McpKeyPageRequest {
    /** The `nextCursor` of the page before. */
    @ApiPropertyOptional({ maxLength: CURSOR_MAX })
    @IsOptional()
    @IsISO8601()
    @MaxLength(CURSOR_MAX)
    readonly cursor?: string

    /** At most this many; 100 when absent. */
    @ApiPropertyOptional({ minimum: 1, maximum: LIMIT_MAX })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(LIMIT_MAX)
    readonly limit?: number
}
