import { ApiProperty } from "@nestjs/swagger"

/** The simulated time. */
export class ClockResponse {
    /** ISO 8601. */
    @ApiProperty() readonly now!: string
    /** How far the clock was moved. */
    @ApiProperty() readonly offsetMs!: number
}
