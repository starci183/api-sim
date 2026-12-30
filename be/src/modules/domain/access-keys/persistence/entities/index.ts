import { AccessKeyEntity } from "./access-key.entity"

export { AccessKeyEntity }

/** The entities of the access-keys capability, named in CORE_ENTITIES of platform/database/entities.ts. */
export const accessKeysEntities: ReadonlyArray<new () => object> = [AccessKeyEntity]
