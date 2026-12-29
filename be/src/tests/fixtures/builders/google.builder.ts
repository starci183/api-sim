import { builder } from "@starci/jest-preset"
import type { GoogleGrant, GoogleToken } from "@modules/domain/google"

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
