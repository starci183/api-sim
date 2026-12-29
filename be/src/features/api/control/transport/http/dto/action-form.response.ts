import { ApiProperty } from "@nestjs/swagger"

/** One action of one vendor, with what a form needs to run it. The words of a screen are the web app's, not here. */
export class ActionFormResponse {
    /** `<vendor>.<action>`, stable: with a property path of `input` it keys the words of the action and its fields. */
    @ApiProperty() readonly id!: string
    /** The vendor id. */
    @ApiProperty() readonly vendor!: string
    /** The HTTP method that runs it. */
    @ApiProperty({ enum: ["POST"] }) readonly method!: "POST"
    /** The path of the control API that runs it, `/_sim/<vendor>/<action>`. */
    @ApiProperty() readonly path!: string
    /** The query parameters that say at which connection it runs: `shop`, and `account` where each bank account has its own. */
    @ApiProperty({ type: [String], enum: ["shop", "account"] }) readonly query!: ReadonlyArray<"shop" | "account">
    /**
     * The input as JSON Schema: `type`, `properties`, `required`, `enum`, `minimum`, `maximum`, `maxLength`, `default` and an
     * English `description` per field. A field that holds the id of something the vendor already has carries
     * `x-sim-source` (on `items` for a list field): the list that offers the choices, as a dot path into `state` of
     * `GET /_sim/state/<vendor>`, or `"profiles"` for `GET /_sim/profiles`. Lists met on the way are all walked
     * (`posts.comments`); the value is the `id` of an element, or the element itself when the path ends in a text
     * (`grants.profileId`).
     */
    @ApiProperty({ type: "object", additionalProperties: true }) readonly input!: object
    /**
     * One input the action accepts on the data of a fresh simulator; an id made at run time (a sign-in page, a publish, a
     * template message) stands as a placeholder sentence.
     */
    @ApiProperty({ type: "object", additionalProperties: true }) readonly example!: object
}
