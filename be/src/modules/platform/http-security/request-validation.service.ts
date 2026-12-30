import { Injectable, ValidationPipe } from "@nestjs/common"
import type { ValidationError } from "class-validator"
import { HttpSecurityError, HttpSecurityErrorCode } from "./errors/http-security.error"

/** The offending fields by their path, so that a key inside an object is named too: `places.meta.handle`. */
const pathsOf = (errors: ReadonlyArray<ValidationError>, at: string): ReadonlyArray<string> =>
    errors.flatMap(({ property, children = [] }) =>
        children.length === 0 ? [`${at}${property}`] : pathsOf(children, `${at}${property}.`),
    )

@Injectable()
/**
 * The global validation pipe: unknown properties are refused, values are transformed to their declared types, and a
 * failure is the capability error naming the offending fields (never Nest's own bad-request exception).
 */
export class RequestValidationService extends ValidationPipe {
    constructor() {
        super({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: (errors: Array<ValidationError>) =>
                new HttpSecurityError({
                    code: HttpSecurityErrorCode.RequestInvalid,
                    params: { fields: pathsOf(errors, "").join(", ") },
                }),
        })
    }
}
