import { ApiPropertyOptional } from "@nestjs/swagger"
import { Transform } from "class-transformer"
import { IsBoolean, IsOptional } from "class-validator"
import { queryFlagOf } from "@modules/platform/simulation"

/** How to write the world. */
export class WorldFileRequest {
    /** True puts the webhook addresses and keys into the file, which is then private. */
    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @Transform(queryFlagOf)
    @IsBoolean()
    readonly keys?: boolean
}

/** What to do with a file. */
export class WorldLoadRequest {
    /** True only tells what the file holds and every mistake of it; nothing changes. */
    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @Transform(queryFlagOf)
    @IsBoolean()
    readonly check?: boolean
}
