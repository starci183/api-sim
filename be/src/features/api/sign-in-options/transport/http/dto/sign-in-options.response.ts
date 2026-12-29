import { ApiProperty } from "@nestjs/swagger"
import type { SignupMode } from "@modules/domain/signup-access"

const MODES: ReadonlyArray<SignupMode> = ["open", "allowlist", "closed"]

/** Which ways of signing in work on this installation. */
export class SignInOptionsResponse {
    /** Whether a Google client is configured. */
    @ApiProperty() readonly google!: boolean
    /** Who may create an account: anyone, only listed addresses, or nobody. Outside `open` the provider doors refuse too. */
    @ApiProperty({ enum: MODES }) readonly signup!: SignupMode
}
