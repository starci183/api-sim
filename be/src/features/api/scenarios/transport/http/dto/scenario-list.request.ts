import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const ID_MAX = 60

/** Which stories to list. */
export class ScenarioListRequest {
    /** A vendor id, or `across` for the stories over several vendors; every story when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly vendor?: string
}
