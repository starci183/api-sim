import { ApiProperty } from "@nestjs/swagger"

/** A plain yes. */
export class DoneResponse {
    /** Always ok. */
    @ApiProperty({ enum: ["ok"] }) readonly status!: "ok"
}
