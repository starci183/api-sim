import { createHmac } from "node:crypto"
import type { SimulationContext, SimulationProfile } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSubject } from "./google-secret.policy"

const HOUR_SECONDS = 3600

const part = (value: object): string => Buffer.from(JSON.stringify(value)).toString("base64url")

/** The claims of a person that the scopes allow, as `userinfo` and the `id_token` carry them. */
export const googleClaims = (profile: SimulationProfile, scopes: ReadonlyArray<string>): Record<string, unknown> => {
    const has = (name: string): boolean =>
        scopes.includes(name) || scopes.includes(`https://www.googleapis.com/auth/userinfo.${name}`)
    const words = profile.name.split(" ")
    const given = words.at(-1) ?? ""
    const family = words.slice(0, -1).join(" ")
    return {
        sub: googleSubject(profile.id),
        ...(has("email") ? { email: profile.email, email_verified: true } : {}),
        ...(has("profile") ? { name: profile.name, given_name: given, family_name: family } : {}),
    }
}

/**
 * A well-shaped `id_token`. The real one is signed RS256 with a key of Google's published set; this one is HS256 with the
 * client secret, since the simulator publishes no keys.
 */
export const googleIdToken = (
    context: SimulationContext<GoogleState>,
    profile: SimulationProfile,
    scopes: ReadonlyArray<string>,
    code: string,
): string => {
    const issued = Math.floor(context.now().getTime() / 1000)
    const nonce = code.split(".")[1]
    const clientId = context.settings.values.clientId ?? ""
    const signed = `${part({ alg: "HS256", typ: "JWT" })}.${part({
        iss: "https://accounts.google.com",
        azp: clientId,
        aud: clientId,
        ...googleClaims(profile, scopes),
        ...(nonce === undefined ? {} : { nonce: Buffer.from(nonce, "base64url").toString("utf8") }),
        iat: issued,
        exp: issued + HOUR_SECONDS,
    })}`
    const signature = createHmac("sha256", context.settings.values.clientSecret ?? "")
        .update(signed)
        .digest("base64url")
    return `${signed}.${signature}`
}
