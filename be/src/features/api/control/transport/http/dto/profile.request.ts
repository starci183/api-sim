import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const TEXT_MAX = 200

/** The fields of a profile; the rules of each are the profile's own. */
export class ProfileRequest {
    /** 1 to 60 characters. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly name?: string
    /** Only the part before @ is kept. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly email?: string
    /** A Vietnamese number. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly phone?: string
    /** One of the avatar colours. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly color?: string
}
