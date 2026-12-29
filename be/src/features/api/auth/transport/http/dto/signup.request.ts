// Managed by @starci/hfs (slot be.feature.auth): starci app check compares this file with its template.
import { ApiProperty } from "@nestjs/swagger"
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator"

/** The posted sign-up data. */
export class SignupRequest {
    /** The sign-in address. */
    @ApiProperty({ type: String, format: "email", maxLength: 254 })
    @IsEmail()
    @MaxLength(254)
    email!: string

    /** The password. */
    @ApiProperty({ type: String, minLength: 8, description: "At least 8 characters and at most 72 bytes" })
    @IsString()
    @MinLength(1)
    @MaxLength(128)
    password!: string

    /** The person's full name, kept on the account's profile keys; left out, the account has none. */
    @ApiProperty({ type: String, required: false, minLength: 1, maxLength: 200 })
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(200)
    name?: string
}
