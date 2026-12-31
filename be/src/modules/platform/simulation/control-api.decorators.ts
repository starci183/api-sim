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

/**
 * How a control door that an access key may use knows the shop it is asked about: `shop`, `only` (query),
 * `id` (path), `own` for a door that itself answers no other shop than the key's, `delivery` for the delivery in the
 * path, or `none` for a door that tells of no shop.
 */
export type KeyDoorShop = "shop" | "only" | "id" | "own" | "delivery" | "none"

/** Opens a control door to access keys, for the shops the calling key made; a door without it does not exist for a key. */
export const KeyDoor = (shop: KeyDoorShop): DoorDecorator => applyDecorators(SetMetadata(KEY_DOOR, shop))
