import { ApiProperty } from "@nestjs/swagger"

/** A made-up person. */
export class ProfileResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** The name. */
    @ApiProperty() readonly name!: string
    /** An address at example.test. */
    @ApiProperty() readonly email!: string
    /** 84 first, digits only. */
    @ApiProperty() readonly phone!: string
    /** The avatar colour. */
    @ApiProperty() readonly color!: string
}
