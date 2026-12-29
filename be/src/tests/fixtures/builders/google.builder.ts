import { builder } from "@starci/jest-preset"
import { GOOGLE_VENDOR, type GoogleGrant, type GoogleReview, type GoogleToken } from "@modules/domain/google"

/** A kit builder of `T`. */
type Build<T> = (overrides?: Partial<T>) => T

/** What the person `p-an` allowed an app, with no scope until a spec names them. */
export const googleGrant: Build<GoogleGrant> = builder<GoogleGrant>({
    id: "grant-1",
    clientId: "app-1",
    profileId: "p-an",
    scopes: [],
    renewalToken: null,
    revoked: false,
})

/** The access token of that grant, good for the first hour of the harness clock. */
export const googleToken: Build<GoogleToken> = builder<GoogleToken>({
    token: "ya29.an",
    grantId: "grant-1",
    expiresAt: "2026-01-15T04:00:00.000Z",
    valid: true,
})

/** Google with An already signed in: `Bearer ya29.an` carries these scopes, for a day of the harness clock. */
export const googleSignedIn = (scopes: ReadonlyArray<string>): typeof GOOGLE_VENDOR => ({
    ...GOOGLE_VENDOR,
    seed: (now, opening) => {
        const state = GOOGLE_VENDOR.seed(now, opening)
        state.grants.push(googleGrant({ scopes: [...scopes] }))
        state.tokens.push(googleToken({ expiresAt: "2026-01-16T03:00:00.000Z" }))
        return state
    },
})

/** Five stars of a customer nobody can play, without words or a reply. */
export const googleReview: Build<GoogleReview> = builder<GoogleReview>({
    id: "review-1",
    profileId: null,
    displayName: "A customer",
    isAnonymous: false,
    stars: 5,
    comment: "",
    created: "2026-01-01T00:00:00.000Z",
    updated: "2026-01-01T00:00:00.000Z",
    reply: null,
})
