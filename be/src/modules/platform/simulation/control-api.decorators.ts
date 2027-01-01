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

/** Metadata key of `@KeyDoor`. */
export const KEY_DOOR: unique symbol = Symbol("platform.simulation.key-door")

/** Metadata key of `@PersonDoor`. */
export const PERSON_DOOR: unique symbol = Symbol("platform.simulation.person-door")

/**
 * How a control door knows the shop it is asked about: `shop`, `only` (query), `id` (path), `body` (the `shop` of the
 * body), `own` for a door that itself answers no other shop than the caller's, `delivery` for the delivery in the path,
 * or `none` for a door that tells of no shop.
 */
export type ShopDoor = "shop" | "only" | "id" | "body" | "own" | "delivery" | "none"

/** Opens a control door to people and to their access keys, each for their own shops. */
export const KeyDoor = (shop: ShopDoor): DoorDecorator => applyDecorators(SetMetadata(KEY_DOOR, shop))

/**
 * Opens a control door to people, each for their own shops; it does not exist for an access key. A door with neither mark
 * is the operators' alone.
 */
export const PersonDoor = (shop: ShopDoor): DoorDecorator => applyDecorators(SetMetadata(PERSON_DOOR, shop))
