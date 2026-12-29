import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const ID_MAX = 60

/** Which runs to list. */
export class ScenarioRunListRequest {
    /** The shop; every shop when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly shop?: string
}
