import { ApiExtraModels, ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"

/** What any vendor may show of a shop. */
export class ShopProfileResponse {
    /** The name. */
    @ApiProperty() readonly name!: string
    /** The id of the logo under `/_sim/pictures`, or null. */
    @ApiProperty({ type: String, nullable: true }) readonly logo!: string | null
    /** The id of the cover picture under `/_sim/pictures`, or null. */
    @ApiProperty({ type: String, nullable: true }) readonly cover!: string | null
    /** The kind of business. */
    @ApiProperty() readonly kind!: string
    /** One or two sentences. */
    @ApiProperty() readonly description!: string
    /** What a customer reads on opening the chat. */
    @ApiProperty() readonly greeting!: string
    /** 84 first, digits only; empty for none. */
    @ApiProperty() readonly phone!: string
    /** The street address. */
    @ApiProperty() readonly address!: string
    /** How many people follow it. */
    @ApiProperty() readonly followers!: number
    /** The mark of a verified account. */
    @ApiProperty() readonly verified!: boolean
}

/** The account of a shop at a vendor. */
export class ShopVendorAccountResponse extends ShopProfileResponse {
    /** What the vendor calls the account, by key; a secret is not among them. */
    @ApiProperty({ type: "object", additionalProperties: { type: "string" } }) readonly fields!: object
    /** Whether each secret of the account is set, by key; its value is never answered. */
    @ApiProperty({ type: "object", additionalProperties: { type: "boolean" } }) readonly secrets!: object
}

/** One bank account of a shop. */
export class ShopBankAccountResponse {
    /** The id within the shop. */
    @ApiProperty() readonly id!: string
    /** The short name of the bank. */
    @ApiProperty() readonly bank!: string
    /** The number. */
    @ApiProperty() readonly number!: string
    /** The name it is registered under. */
    @ApiProperty() readonly holder!: string
    /** Accounts with the same word share one connection at the payment vendor; empty is the shop's first. */
    @ApiProperty() readonly connection!: string
    /** Whole VND before the first transfer. */
    @ApiProperty() readonly balance!: number
}

@ApiExtraModels(ShopVendorAccountResponse)
/** One invented shop. */
export class ShopResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** What the simulator calls it. */
    @ApiProperty() readonly name!: string
    /** The account it belongs to; absent for one that is everybody's or the operators'. */
    @ApiPropertyOptional() readonly ownerId?: string
    /** The access key that made it; absent for a shop a signed-in person made. */
    @ApiPropertyOptional() readonly madeByKey?: string
    /** True for the shop a person starts with, which opens with sample data. */
    @ApiPropertyOptional() readonly isSample?: boolean
    /** True once anything was done at the shop a person starts with. */
    @ApiPropertyOptional() readonly isUsed?: boolean
    /** Its accounts at the vendors, by vendor id. */
    @ApiProperty({
        type: "object",
        additionalProperties: { $ref: "#/components/schemas/ShopVendorAccountResponse" },
    })
    readonly places!: object
    /** Where it is paid. */
    @ApiProperty({ type: [ShopBankAccountResponse] }) readonly bankAccounts!: ReadonlyArray<ShopBankAccountResponse>
}
