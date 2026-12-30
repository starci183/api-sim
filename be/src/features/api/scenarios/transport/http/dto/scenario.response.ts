import { ApiProperty } from "@nestjs/swagger"

/** A text in the two languages of the screens. */
export class ScenarioWordsResponse {
    /** Vietnamese. */
    @ApiProperty() readonly vi!: string
    /** English. */
    @ApiProperty() readonly en!: string
}

/** One step of a story. */
export class ScenarioStepResponse {
    /** Something is done, time passes, or the app is waited for. */
    @ApiProperty({ enum: ["do", "wait", "expect"] }) readonly kind!: "do" | "wait" | "expect"
    /** The vendor it happens at. */
    @ApiProperty() readonly vendor!: string
    /** The screen of the vendor it is seen on; null where the vendor has one, or none. */
    @ApiProperty({ type: String, nullable: true }) readonly screen!: string | null
    /** What it says; null for a pause nobody has to know of. */
    @ApiProperty({ type: ScenarioWordsResponse, nullable: true }) readonly title!: ScenarioWordsResponse | null
}

/** One story. */
export class ScenarioResponse {
    /** The id, `<vendor>-<what>`. */
    @ApiProperty() readonly id!: string
    /** The vendor id, or `across`. */
    @ApiProperty() readonly vendor!: string
    /** Every vendor it touches, in the order it reaches them. */
    @ApiProperty({ type: [String] }) readonly vendors!: ReadonlyArray<string>
    /** What it is called. */
    @ApiProperty({ type: ScenarioWordsResponse }) readonly title!: ScenarioWordsResponse
    /** What happens in it. */
    @ApiProperty({ type: ScenarioWordsResponse }) readonly summary!: ScenarioWordsResponse
    /** Its steps; a run names them by their place in this list. */
    @ApiProperty({ type: [ScenarioStepResponse] }) readonly steps!: ReadonlyArray<ScenarioStepResponse>
}
