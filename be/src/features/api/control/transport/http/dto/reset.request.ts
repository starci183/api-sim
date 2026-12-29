import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const ID_MAX = 60

/** What to reset. */
export class ControlResetRequest {
    /** One vendor; absent resets everything. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly vendor?: string
}
