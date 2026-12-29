import { ApiProperty } from "@nestjs/swagger"
import type { SimulationAttempt } from "@modules/platform/simulation"

/** One webhook with its tries. */
export class DeliveryResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** The vendor. */
    @ApiProperty() readonly vendor!: string
    /** The shop it is about. */
    @ApiProperty() readonly shop!: string
    /** The event name. */
    @ApiProperty() readonly type!: string
    /** Where it goes. */
    @ApiProperty() readonly url!: string
    /** Where it stands. */
    @ApiProperty({ enum: ["waiting", "sending", "delivered", "failed"] })
    readonly state!: "waiting" | "sending" | "delivered" | "failed"
    /** Every try. */
    @ApiProperty({ type: "array", items: { type: "object" } }) readonly attempts!: ReadonlyArray<SimulationAttempt>
    /** Simulated time of the next try. */
    @ApiProperty({ oneOf: [{ type: "string" }, { type: "null" }] }) readonly nextAttemptAt!: string | null
    /** Whether the vendor publishes its retry schedule. */
    @ApiProperty() readonly scheduleIsPublished!: boolean
    /** Retries still to come, the planned one included; 0 once delivered or failed. */
    @ApiProperty({ minimum: 0 }) readonly retriesLeft!: number
}
