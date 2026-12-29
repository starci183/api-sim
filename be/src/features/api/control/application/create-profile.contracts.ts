import type { ProfileInput } from "@modules/platform/simulation"
/** What the operation takes. */
export interface CreateProfileRequest {
    /** The fields the caller gave for the new profile; the rest are made up. */
    readonly input: ProfileInput
}
