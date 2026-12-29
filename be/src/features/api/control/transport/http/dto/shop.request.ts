import { ApiExtraModels, ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"
import { Type } from "class-transformer"
import {
    ArrayMaxSize,
    IsArray,
    IsBoolean,
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
    ValidateNested,
} from "class-validator"

const TEXT_MAX = 400
const PICTURE_MAX = 1_400_000
const FOLLOWERS_MAX = 100_000_000
const ACCOUNTS_MAX = 5

/** What any vendor may show of the shop; the rules of each field are the shop's own. */
export class ShopProfileRequest {
    /** 1 to 60 characters. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly name?: string
    /** A PNG, JPEG or WebP picture as a `data:` URL; null takes it away. */
    @ApiPropertyOptional({ type: String, nullable: true, maxLength: PICTURE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(PICTURE_MAX)
    readonly logo?: string | null
    /** A PNG, JPEG or WebP picture as a `data:` URL; null takes it away. */
    @ApiPropertyOptional({ type: String, nullable: true, maxLength: PICTURE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(PICTURE_MAX)
    readonly cover?: string | null
    /** The kind of business. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly kind?: string
    /** One or two sentences about the shop. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(TEXT_MAX)
    readonly description?: string
    /** What a customer reads on opening the chat. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(TEXT_MAX)
    readonly greeting?: string
    /** A Vietnamese number, or empty. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly phone?: string
    /** The street address in one line. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(TEXT_MAX)
    readonly address?: string
    /** How many people follow it. */
    @ApiPropertyOptional({ minimum: 0, maximum: FOLLOWERS_MAX })
    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(FOLLOWERS_MAX)
    readonly followers?: number
    /** Whether it carries the vendor's mark of a verified account. */
    @ApiPropertyOptional() @IsOptional() @IsBoolean() readonly verified?: boolean
}

/** What one place shows of the shop. */
export class ShopAccountRequest extends ShopProfileRequest {
    /** The name in links, without the `@`. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(TEXT_MAX)
    readonly handle?: string
}

/** The account of the shop at a vendor that declares the form of one; `accountForm` of the vendor says what it shows. */
export class ShopVendorAccountRequest extends ShopProfileRequest {
    /** What the vendor calls the account, by key. */
    @ApiPropertyOptional({ type: "object", additionalProperties: { type: "string", maxLength: TEXT_MAX } })
    @IsOptional()
    @IsString({ each: true })
    @MaxLength(TEXT_MAX, { each: true })
    @Type(() => String)
    readonly fields?: Map<string, string>
}

/** One bank account of the shop. */
export class ShopBankAccountRequest {
    /** The id of an account the shop has; absent for a new one. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly id?: string
    /** The short name of the bank. */
    @ApiProperty({ maxLength: TEXT_MAX }) @IsString() @MaxLength(TEXT_MAX) readonly bank!: string
    /** 6 to 19 digits. */
    @ApiProperty({ maxLength: TEXT_MAX }) @IsString() @MaxLength(TEXT_MAX) readonly number!: string
    /** The name it is registered under; made from the shop's name when absent. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(TEXT_MAX)
    readonly holder?: string
}

@ApiExtraModels(ShopVendorAccountRequest)
/** What to set of a shop; a missing field stays as it is. */
export class ShopRequest {
    /** What the simulator calls it; a new shop starts with it as its name at every place. */
    @ApiPropertyOptional({ maxLength: TEXT_MAX }) @IsOptional() @IsString() @MaxLength(TEXT_MAX) readonly name?: string
    /** What the Page and its Instagram shows. */
    @ApiPropertyOptional({ type: () => ShopAccountRequest })
    @IsOptional()
    @ValidateNested()
    @Type(() => ShopAccountRequest)
    readonly facebook?: ShopAccountRequest
    /** What the OA shows. */
    @ApiPropertyOptional({ type: () => ShopAccountRequest })
    @IsOptional()
    @ValidateNested()
    @Type(() => ShopAccountRequest)
    readonly zalo?: ShopAccountRequest
    /** What the TikTok account shows. */
    @ApiPropertyOptional({ type: () => ShopAccountRequest })
    @IsOptional()
    @ValidateNested()
    @Type(() => ShopAccountRequest)
    readonly tiktok?: ShopAccountRequest
    /** What the Google business location shows. */
    @ApiPropertyOptional({ type: () => ShopAccountRequest })
    @IsOptional()
    @ValidateNested()
    @Type(() => ShopAccountRequest)
    readonly google?: ShopAccountRequest
    /** What the Telegram bot shows. */
    @ApiPropertyOptional({ type: () => ShopAccountRequest })
    @IsOptional()
    @ValidateNested()
    @Type(() => ShopAccountRequest)
    readonly telegram?: ShopAccountRequest
    /** The accounts at the vendors that declare the form of one, by vendor id; a vendor left out keeps its own. */
    @ApiPropertyOptional({
        type: "object",
        additionalProperties: { $ref: "#/components/schemas/ShopVendorAccountRequest" },
    })
    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => ShopVendorAccountRequest)
    readonly places?: Map<string, ShopVendorAccountRequest>
    /** The whole list of bank accounts, at least one; absent keeps it. */
    @ApiPropertyOptional({ type: [ShopBankAccountRequest], maxItems: ACCOUNTS_MAX })
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(ACCOUNTS_MAX)
    @ValidateNested({ each: true })
    @Type(() => ShopBankAccountRequest)
    readonly bankAccounts?: Array<ShopBankAccountRequest>
}
