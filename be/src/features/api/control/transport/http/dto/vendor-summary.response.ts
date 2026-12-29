import { ApiProperty } from "@nestjs/swagger"
import type { SimulationErrorKind, SimulationMode, SimulationRetrySpeed } from "@modules/platform/simulation"
import { VendorTraitsResponse } from "./vendor-traits.response"

/** The mode of a vendor. */
export class ModeSettingResponse {
    /** The mode. */
    @ApiProperty({ enum: ["normal", "duplicate", "slow", "error", "expired"] }) readonly mode!: SimulationMode
    /** Whether an error comes before or after the work. */
    @ApiProperty({ enum: ["before", "after"] }) readonly errorKind!: SimulationErrorKind
    /** Uses left; null keeps the mode. */
    @ApiProperty({ oneOf: [{ type: "number" }, { type: "null" }] }) readonly remaining!: number | null
}

/** One vendor in short. */
export class VendorSummaryResponse extends VendorTraitsResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** The shop this is about. */
    @ApiProperty() readonly shop!: string
    /** The name shown. */
    @ApiProperty() readonly title!: string
    /** Its own port. */
    @ApiProperty() readonly origin!: string
    /** The mode. */
    @ApiProperty({ type: ModeSettingResponse }) readonly mode!: ModeSettingResponse
    /** The retry speed. */
    @ApiProperty({ enum: ["real", "fast"] }) readonly retrySpeed!: SimulationRetrySpeed
    /** Where webhooks go. */
    @ApiProperty() readonly webhookUrl!: string
}
