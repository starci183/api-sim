import { ApiProperty } from "@nestjs/swagger"

/** The simulator serves. */
export class HealthResponse {
    /** Always ok. */
    @ApiProperty({ enum: ["ok"] }) readonly status!: "ok"
    /** The version. */
    @ApiProperty() readonly version!: string
}
