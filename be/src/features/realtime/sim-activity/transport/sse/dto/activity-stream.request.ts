import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const ID_MAX = 60

/** Which shops to tell of. */
export class ActivityStreamRequest {
    /** Only this shop and what concerns every shop, so that the stream tells nothing of another; all when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly only?: string
}
