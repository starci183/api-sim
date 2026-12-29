import type { GoogleProfile } from "@modules/integrations/passport"
import { injector, type TypedParameterDecorator } from "@modules/platform/composition"

/** Who may come in through Google or another sign-in provider: the capability that keeps the rule implements this, and the identity module binds it. */
export interface ExternalAdmission {
    /** Throws the refusal of a profile whose address may not come in. It is asked before anything is read or written. */
    admit(profile: GoogleProfile): void
}

/** Token of the admission of external sign-ins. */
export const EXTERNAL_ADMISSION: unique symbol = Symbol("domain.identity.external-admission")

/** Injects the admission of external sign-ins. Parameter type: ExternalAdmission. */
export const InjectExternalAdmission = (): TypedParameterDecorator<ExternalAdmission> =>
    injector<ExternalAdmission>(EXTERNAL_ADMISSION)
