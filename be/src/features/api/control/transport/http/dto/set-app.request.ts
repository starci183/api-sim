import { ApiPropertyOptional } from "@nestjs/swagger"
import { Type } from "class-transformer"
import { IsObject, IsOptional, IsString, MaxLength, ValidateNested } from "class-validator"
import { SettingValuesRequest } from "./setting-values.request"

const URL_MAX = 2048

/** A change of a vendor's webhook address and settings; the engine checks each value against the vendor's fields. */
export class SetAppRequest {
    /** Where the vendor's webhooks go. */
    @ApiPropertyOptional({ maxLength: URL_MAX })
    @IsOptional()
    @IsString()
    @MaxLength(URL_MAX)
    readonly webhookUrl?: string
    /** Settings by field id. */
    @ApiPropertyOptional({ type: () => SettingValuesRequest })
    @IsOptional()
    @IsObject()
    @ValidateNested()
    @Type(() => SettingValuesRequest)
    readonly values?: SettingValuesRequest
}
