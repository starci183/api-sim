// Managed by @starci/hfs (slot be.feature.auth): starci app check compares this file with its template.
import type { HttpExchange } from "@modules/integrations/passport"

/** One cookie door of sign-in: the request and response the strategy or the refresh cookie work on. */
export interface ExchangeRequest {
    /** The request and response. */
    readonly exchange: HttpExchange
}

/** One cookie door of a sign-in provider other than Google: the provider id (`github`) and the request and response. */
export interface ProviderExchangeRequest extends ExchangeRequest {
    /** The provider id, as the sign-in provider names itself. */
    readonly provider: string
}

/** A request with nothing in it. */
export type EmptyRequest = Record<string, never>

/** The posted data of the signup door, with the request and response its session cookie works on. */
export interface SignupData extends ExchangeRequest {
    /** The sign-in address. */
    readonly email: string
    /** The chosen password. */
    readonly password: string
    /** The person's full name, when the request names one. */
    readonly name: string | undefined
}
