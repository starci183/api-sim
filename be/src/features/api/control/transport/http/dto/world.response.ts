import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"

/** One mistake of a file. */
export class WorldProblemResponse {
    /** The place, such as `shops[1].posts[0].on`; empty for the file itself. */
    @ApiProperty() readonly at!: string
    /** What is wrong, as a stable code. */
    @ApiProperty() readonly code!: string
    /** The same in one sentence. */
    @ApiProperty() readonly message!: string
    /** The numbers and words the sentence names. */
    @ApiProperty({ type: "object", additionalProperties: true }) readonly values!: object
}

/** One shop of a file. */
export class WorldShopResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** The name. */
    @ApiProperty() readonly name!: string
    /** True when a shop with this id is here already, so its keys stay. */
    @ApiProperty() readonly isKnown!: boolean
}

/** What a file holds, or what is wrong with it. */
export class WorldCheckResponse {
    /** True when the file can be loaded. */
    @ApiProperty() readonly ok!: boolean
    /** Every mistake, at most a hundred. */
    @ApiProperty({ type: [WorldProblemResponse] }) readonly problems!: ReadonlyArray<WorldProblemResponse>
    /** What the file calls itself. */
    @ApiProperty() readonly name!: string
    /** Its shops. */
    @ApiProperty({ type: [WorldShopResponse] }) readonly shops!: ReadonlyArray<WorldShopResponse>
    /** How many people. */
    @ApiProperty() readonly people!: number
    /** How many posts. */
    @ApiProperty() readonly posts!: number
    /** How many conversations. */
    @ApiProperty() readonly conversations!: number
    /** How many reviews. */
    @ApiProperty() readonly reviews!: number
    /** How many transfers. */
    @ApiProperty() readonly transactions!: number
    /** Whether it brings keys along. */
    @ApiProperty() readonly hasKeys!: boolean
}

/** The world as a file that loads again. */
export class WorldFileResponse {
    /** The version of the form. */
    @ApiProperty({ enum: [1] }) readonly apiSimWorld!: 1
    /** What the file calls itself. */
    @ApiPropertyOptional() readonly name?: string
    /** The people. */
    @ApiProperty({ type: "array", items: { type: "object" } }) readonly people!: ReadonlyArray<object>
    /** The pictures by name, as `data:` URLs. */
    @ApiPropertyOptional({ type: "object", additionalProperties: { type: "string" } }) readonly pictures?: object
    /** The shops. */
    @ApiProperty({ type: "array", items: { type: "object" } }) readonly shops!: ReadonlyArray<object>
}
