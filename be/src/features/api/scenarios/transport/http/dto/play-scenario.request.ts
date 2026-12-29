import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator"
import type { ScenarioSpeed } from "@modules/domain/scenarios"

const ID_MAX = 60
const SPEEDS: ReadonlyArray<ScenarioSpeed> = [1, 3]

/** How to play a story. */
export class PlayScenarioRequest {
    /** The shop it plays at; the first when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly shop?: string
    /** Who plays the customer; the person the story names when absent. */
    @ApiPropertyOptional({ maxLength: ID_MAX }) @IsOptional() @IsString() @MaxLength(ID_MAX) readonly profile?: string
    /** 1 for pauses as between people, 3 for three times as fast. */
    @ApiPropertyOptional({ type: Number, enum: SPEEDS }) @IsOptional() @IsIn(SPEEDS) readonly speed?: ScenarioSpeed
}
