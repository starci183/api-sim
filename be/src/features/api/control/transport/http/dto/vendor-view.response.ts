import { ApiProperty } from "@nestjs/swagger"
import type { SimulationRetrySpeed } from "@modules/platform/simulation"
import { DeliveryResponse } from "./delivery.response"
import { ModeSettingResponse } from "./vendor-summary.response"
import { VendorTraitsResponse } from "./vendor-traits.response"

/** Everything a screen reads about one vendor. */
export class VendorViewResponse extends VendorTraitsResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** The shop this is about. */
    @ApiProperty() readonly shop!: string
    /** The bank account each connection of the shop is reached by; one empty entry where the vendor keeps one. */
    @ApiProperty({ type: [String] }) readonly accounts!: ReadonlyArray<string>
    /** The one of them this is about. */
    @ApiProperty() readonly account!: string
    /** The name shown. */
    @ApiProperty() readonly title!: string
    /** Its own port. */
    @ApiProperty() readonly origin!: string
    /** The mode. */
    @ApiProperty({ type: ModeSettingResponse }) readonly mode!: ModeSettingResponse
    /** The retry speed. */
    @ApiProperty({ enum: ["real", "fast"] }) readonly retrySpeed!: SimulationRetrySpeed
    /** The webhook address and the values, secrets in clear. */
    @ApiProperty({ type: "object", additionalProperties: true }) readonly settings!: object
    /** The fields of the settings form. */
    @ApiProperty({ type: "array", items: { type: "object" } }) readonly fields!: ReadonlyArray<object>
    /** The vendor's own data. */
    @ApiProperty({ type: "object", additionalProperties: true }) readonly state!: unknown
    /** The webhooks. */
    @ApiProperty({ type: [DeliveryResponse] }) readonly deliveries!: ReadonlyArray<DeliveryResponse>
}
