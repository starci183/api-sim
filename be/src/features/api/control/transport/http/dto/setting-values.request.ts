import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString, MaxLength } from "class-validator"

const VALUE_MAX = 2000

/**
 * The settings a vendor can have, one field per key of any vendor's settings form; the engine refuses a key the addressed
 * vendor does not declare. A vendor that adds a setting adds its key here.
 */
export class SettingValuesRequest {
    /** The `apiToken` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly apiToken?: string
    /** The `appId` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly appId?: string
    /** The `appSecret` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly appSecret?: string
    /** The `audited` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly audited?: string
    /** The `authMode` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly authMode?: string
    /** The `autoFinish` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly autoFinish?: string
    /** The `clientId` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly clientId?: string
    /** The `clientKey` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly clientKey?: string
    /** The `clientSecret` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly clientSecret?: string
    /** The `codePrefix` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly codePrefix?: string
    /** The `eventType` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly eventType?: string
    /** The `instagramCommentId` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly instagramCommentId?: string
    /** The `oaSecretKey` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly oaSecretKey?: string
    /** The `pageToken` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly pageToken?: string
    /** The `retryOnServerError` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly retryOnServerError?: string
    /** The `signaturePrefix` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly signaturePrefix?: string
    /** The `skipWithoutCode` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly skipWithoutCode?: string
    /** The `verifyToken` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly verifyToken?: string
    /** The `webhookApiKey` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly webhookApiKey?: string
    /** The `webhookSecret` setting. */
    @ApiPropertyOptional({ maxLength: VALUE_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(VALUE_MAX)
    readonly webhookSecret?: string
}
