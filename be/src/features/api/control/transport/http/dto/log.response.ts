import { ApiProperty } from "@nestjs/swagger"
import type { SimulationLogEntry } from "@modules/platform/simulation"

/** Lines of the log. */
export class LogResponse {
    /** The lines, oldest first, secrets masked. */
    @ApiProperty({ type: "array", items: { type: "object" } }) readonly entries!: ReadonlyArray<SimulationLogEntry>
    /** The sequence to ask after next time. */
    @ApiProperty() readonly last!: number
}
