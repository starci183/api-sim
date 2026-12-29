import { ApiPropertyOptional } from "@nestjs/swagger"
import { Transform, Type } from "class-transformer"
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator"
import { queryFlagOf } from "@modules/platform/simulation"

const KINDS: ReadonlyArray<"api" | "webhook" | "control"> = ["api", "webhook", "control"]
const ID_MAX = 60
const LIMIT_MAX = 2000
const SEARCH_MAX = 200

/** Which lines of the log. */
export class LogRequest {
    /** One line, by its `id`; with `shop`, only when the line is that shop's. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly id?: string

    /** One vendor. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly vendor?: string

    /** One shop; `after`, `before` and the answer then count the lines of that shop alone. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly shop?: string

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

    /** Only lines before this sequence, to read older ones. */
    @ApiPropertyOptional({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(Number.MAX_SAFE_INTEGER)
    readonly before?: number

    /** Only lines whose target holds these words, taken literally; case and accents do not count. */
    @ApiPropertyOptional({ maxLength: SEARCH_MAX }) @IsOptional() @IsString() @MaxLength(SEARCH_MAX) readonly q?: string

    /** True for only the failed lines: a named failure, no answer, or a status of 400 or more. */
    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @Transform(queryFlagOf)
    @IsBoolean()
    readonly failed?: boolean

    /** At most this many; 100 when absent. */
    @ApiPropertyOptional({ minimum: 1, maximum: LIMIT_MAX })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(LIMIT_MAX)
    readonly limit?: number
}
