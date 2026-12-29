import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const ID_MAX = 60

/** Which shops to tell of. */
export class ShopListRequest {
    /** Only this shop, so that the answer names no other; every shop when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly only?: string
}
