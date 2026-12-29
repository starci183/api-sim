import { ApiProperty } from "@nestjs/swagger"

/** What one place shows of a shop. */
export class ShopAccountResponse {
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
    /** The name in links; empty at a place that has none. */
    @ApiProperty() readonly handle!: string
}

/** The profile of a shop at every place. */
export class ShopAccountsResponse {
    /** The Page and its Instagram. */
    @ApiProperty({ type: ShopAccountResponse }) readonly facebook!: ShopAccountResponse
    /** The OA. */
    @ApiProperty({ type: ShopAccountResponse }) readonly zalo!: ShopAccountResponse
    /** The TikTok account. */
    @ApiProperty({ type: ShopAccountResponse }) readonly tiktok!: ShopAccountResponse
    /** The Google business location. */
    @ApiProperty({ type: ShopAccountResponse }) readonly google!: ShopAccountResponse
    /** The Telegram bot. */
    @ApiProperty({ type: ShopAccountResponse }) readonly telegram!: ShopAccountResponse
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

/** One invented shop. */
export class ShopResponse {
    /** The id. */
    @ApiProperty() readonly id!: string
    /** What the simulator calls it. */
    @ApiProperty() readonly name!: string
    /** What each place shows of it. */
    @ApiProperty({ type: ShopAccountsResponse }) readonly accounts!: ShopAccountsResponse
    /** Where it is paid. */
    @ApiProperty({ type: [ShopBankAccountResponse] }) readonly bankAccounts!: ReadonlyArray<ShopBankAccountResponse>
}
