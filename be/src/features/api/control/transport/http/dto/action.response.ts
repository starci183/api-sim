import { ApiProperty } from "@nestjs/swagger"

/** What an action made. */
export class ActionResponse {
    /** The webhooks a test waits for. */
    @ApiProperty({ type: [String] }) readonly deliveryIds!: ReadonlyArray<string>
    /** What the vendor made. */
    @ApiProperty({ type: "object", additionalProperties: true }) readonly result!: unknown
}
