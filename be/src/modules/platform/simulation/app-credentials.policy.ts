import type { SimulationSettingField } from "@modules/platform/simulation-vendor"

/** One half of a vendor's app credential pair: the setting that holds it and how its generated test value starts. */
export interface AppCredentialName {
    /** The setting key the value is stored under, such as a client id or secret. */
    readonly key: string
    /** Put in front of the random hex of the generated test value. */
    readonly prefix: string
}

/**
 * The two settings an app signs in to a vendor with: a public id of 16 hex characters shown as text, and a secret of 32
 * that the screens mask.
 */
export const appCredentialSettings = (
    id: AppCredentialName,
    secret: AppCredentialName,
): ReadonlyArray<SimulationSettingField> => [
    { key: id.key, kind: "text", identity: true, initial: { prefix: id.prefix, hex: 16 } },
    { key: secret.key, kind: "secret", initial: { prefix: secret.prefix, hex: 32 } },
]
