import { ApiProperty } from "@nestjs/swagger"

/** What the caller may do here. */
export class ViewerResponse {
    /** The id of the account, as `SIM_OPERATORS` names it. */
    @ApiProperty() readonly id!: string
    /** Whether the caller may move the clock, load and save a world file and reset everything. */
    @ApiProperty() readonly isOperator!: boolean
    /** Whether everybody here sees and changes the same shops. */
    @ApiProperty() readonly isShared!: boolean
}
