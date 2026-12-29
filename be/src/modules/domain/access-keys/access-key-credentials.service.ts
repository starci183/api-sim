import { Injectable } from "@nestjs/common"
import { IsNull, type EntityManager } from "typeorm"
import type { AccountCredentials } from "@modules/domain/identity"
import { AccessKeyEntity } from "./persistence/entities"

@Injectable()
/** Ends the access keys of an account that its rightful owner takes over: whoever made them knew the password, not the mailbox. */
export class AccessKeyCredentialsService implements AccountCredentials {
    /** Revokes every key of the account that still works, inside the transaction of the takeover. */
    async endAll(scoped: EntityManager, userId: string, now: Date): Promise<void> {
        await scoped.update(AccessKeyEntity, { userId, revokedAt: IsNull() }, { revokedAt: now, slot: null })
    }
}
