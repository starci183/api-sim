import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const ID_MAX = 60

/** Which connection of the vendor a call is about. */
export class ConnectionRequest {
    /** The shop; the first when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly shop?: string
    /** A bank account of the shop, where the vendor keeps one connection for each; the first when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly account?: string
}
