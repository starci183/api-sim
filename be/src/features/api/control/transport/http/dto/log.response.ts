import { ApiProperty } from "@nestjs/swagger"
import type { SimulationLogEntry } from "@modules/platform/simulation"

/** Lines of the log. */
export class LogResponse {
    /** An opaque text, new at each start of the API. When it changes, the sequences start again from 1. */
    @ApiProperty() readonly run!: string
    /** The lines, oldest first, secrets masked. */
    @ApiProperty({ type: "array", items: { type: "object" } }) readonly entries!: ReadonlyArray<SimulationLogEntry>
    /** The sequence to ask after next time, with the same `shop`. */
    @ApiProperty() readonly last!: number
}
