import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common"
import type { Request } from "express"
import { normalizeEmail } from "@modules/integrations/passport"
import { SignupAccessError, SignupAccessErrorCode } from "./errors/signup-access.error"
import { InjectSignupAccessRules } from "./signup-access.decorators"
import type { SignupAccessRules } from "./signup-access.contracts"

/** The controller of the sign-in doors. Its doors are told apart by handler name, which no spelling of a path changes. */
const CONTROLLER = "AuthController"
const SIGNUP = "signup"
/** A first sign-in through a provider creates an account too, so these doors close while sign-up is restricted. */
const PROVIDER_DOORS: ReadonlySet<string> = new Set(["google", "googleCallback", "github", "githubCallback"])

@Injectable()
/** Refuses a new account for an address that may not sign up; every other door passes. */
export class SignupGuard implements CanActivate {
    constructor(@InjectSignupAccessRules() private readonly rules: SignupAccessRules) {}

    /** Admits a listed address to sign-up, and any request while sign-up is open. */
    canActivate(context: ExecutionContext): boolean {
        const { allowlist } = this.rules
        if (allowlist === null || context.getClass().name !== CONTROLLER) return true
        const door = context.getHandler().name
        if (PROVIDER_DOORS.has(door)) throw new SignupAccessError({ code: SignupAccessErrorCode.Closed })
        if (door !== SIGNUP) return true
        const body: unknown = context.switchToHttp().getRequest<Request>().body
        const email = typeof body === "object" && body !== null && "email" in body ? body.email : undefined
        // A body without a text address is left to the validation of the door.
        if (typeof email !== "string" || allowlist.includes(normalizeEmail(email))) return true
        // Said before any account is read, so the refusal tells nothing about which addresses have one.
        throw new SignupAccessError({ code: SignupAccessErrorCode.Closed })
    }
}
