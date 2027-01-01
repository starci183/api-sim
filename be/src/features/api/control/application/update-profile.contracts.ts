import type { ControlCaller, ControlProfileService } from "@modules/platform/simulation"

type ProfileInput = Parameters<ControlProfileService["create"]>[0]
/** What the operation takes. */
export interface UpdateProfileRequest {
    /** The profile to change. */
    readonly id: string
    /** The fields to replace; the others stay. */
    readonly input: ProfileInput
    /** Who asks. */
    readonly caller: ControlCaller
}
