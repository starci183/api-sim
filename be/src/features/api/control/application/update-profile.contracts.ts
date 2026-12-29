import type { ProfileInput } from "@modules/platform/simulation"
/** What the operation takes. */
export interface UpdateProfileRequest {
    /** The profile to change. */
    readonly id: string
    /** The fields to replace; the others stay. */
    readonly input: ProfileInput
}
