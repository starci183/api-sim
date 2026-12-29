import { ApiProperty } from "@nestjs/swagger"
import { IsString, MaxLength, MinLength } from "class-validator"

const NAME_MAX = 60

/** A key to make. */
export class NewMcpKeyRequest {
    /** What the owner calls it, 1 to 60 characters. */
    @ApiProperty({ minLength: 1, maxLength: NAME_MAX })
    @IsString()
    @MinLength(1)
    @MaxLength(NAME_MAX)
    readonly name!: string
}
