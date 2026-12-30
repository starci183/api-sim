import { ApiProperty } from "@nestjs/swagger"

/** One thing a vendor calls the account of a shop by. */
export class VendorAccountFieldResponse {
    /** The key of the value under `fields`. */
    @ApiProperty() readonly key!: string
    /** The form of a value, as the source of a regular expression. */
    @ApiProperty() readonly pattern!: string
    /** What to say of a value of another form, in English. */
    @ApiProperty() readonly refusal!: string
    /** True when no two shops may hold the same value. */
    @ApiProperty() readonly isIdentity!: boolean
    /** True for a value nobody can read again; the shop says under `secrets` whether it is set. */
    @ApiProperty() readonly isSecret!: boolean
}

/** The account a shop has at a vendor; its values stand in the shop under `places.<vendor id>`. */
export class VendorAccountFormResponse {
    /** What the vendor shows of a shop besides its name. */
    @ApiProperty({ type: [String] }) readonly shows!: ReadonlyArray<string>
    /** What it calls the account. */
    @ApiProperty({ type: [VendorAccountFieldResponse] }) readonly fields!: ReadonlyArray<VendorAccountFieldResponse>
}

/** What a vendor has at all. */
export class VendorTraitsResponse {
    /** False for a vendor whose API is not simulated: it has no port and no lines of its own in the log. */
    @ApiProperty() readonly hasApi!: boolean
    /** False for a vendor that sends no webhooks. */
    @ApiProperty() readonly hasWebhook!: boolean
    /** Whether the app says where webhooks go in the settings or only by a call; null without webhooks. */
    @ApiProperty({ type: String, enum: ["setting", "call"], nullable: true })
    readonly webhookBy!: "setting" | "call" | null
    /** The account a shop has here; null for a vendor that declares none. */
    @ApiProperty({ type: VendorAccountFormResponse, nullable: true })
    readonly accountForm!: VendorAccountFormResponse | null
}
