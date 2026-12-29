import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common"
import type { Request } from "express"
import { SignupAccessError, SignupAccessErrorCode } from "./errors/signup-access.error"
import { InjectSignupAccessRules } from "./signup-access.decorators"
import type { SignupAccessRules } from "./signup-access.contracts"
import { isAdmitted, isClosed } from "./signup-allowlist.policy"

/** The controller of the sign-in doors. Its doors are told apart by handler name, which no spelling of a path changes. */
const CONTROLLER = "AuthController"
const SIGNUP = "signup"
/** A first sign-in through a provider creates an account too, so these doors close with sign-up. With a list they stay open: the address is known only when the browser comes back, and `SignupAdmissionService` holds it against the list then. */
const PROVIDER_DOORS: ReadonlySet<string> = new Set(["google", "googleCallback", "github", "githubCallback"])

@Injectable()
/** Refuses a new account for an address that may not sign up; every other door passes. */
export class SignupGuard implements CanActivate {
    constructor(@InjectSignupAccessRules() private readonly rules: SignupAccessRules) {}

    /** Admits a listed address to sign-up, and any request while sign-up is open. Nobody comes through a provider door while sign-up is closed. */
    canActivate(context: ExecutionContext): boolean {
        if (this.rules.allowlist === null || context.getClass().name !== CONTROLLER) return true
        const door = context.getHandler().name
        if (PROVIDER_DOORS.has(door) && isClosed(this.rules))
            throw new SignupAccessError({ code: SignupAccessErrorCode.Closed })
        if (door !== SIGNUP) return true
        const body: unknown = context.switchToHttp().getRequest<Request>().body
        const email = typeof body === "object" && body !== null && "email" in body ? body.email : undefined
        // A body without a text address is left to the validation of the door.
        if (typeof email !== "string" || isAdmitted(this.rules, email)) return true
        // Said before any account is read, so the refusal tells nothing about which addresses have one.
        throw new SignupAccessError({ code: SignupAccessErrorCode.Closed })
    }
}
