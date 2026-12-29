import { SetMetadata, applyDecorators } from "@nestjs/common"
import type { DoorDecorator } from "@modules/platform/composition"
import { ServerToServer } from "@modules/platform/http-security"

/** Metadata key of `@ControlApi`. */
export const CONTROL_API: unique symbol = Symbol("platform.simulation.control-api")

/**
 * Marks a controller of the control API: {@link ControlOriginGuard} checks who calls it, and `AuthGuard` asks for an
 * account. A test program proves itself with its bearer token, which no browser attaches by itself, so it owes no
 * Origin; a request with a cookie still owes an allowed one.
 */
export const ControlApi = (): DoorDecorator => applyDecorators(SetMetadata(CONTROL_API, true), ServerToServer())
