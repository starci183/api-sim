import { Column, Entity, PrimaryColumn } from "typeorm"

@Entity({ schema: "public", name: "access_keys" })
/** One access key of a person, mapped from public.access_keys. */
export class AccessKeyEntity {
    /** The key id, which the key text carries before its secret. */
    @PrimaryColumn({ name: "id", type: "uuid" })
    id!: string

    /** The account that owns the key. */
    @Column({ name: "user_id", type: "uuid" })
    userId!: string

    /** The name the owner gave it. */
    @Column({ name: "name", type: "varchar", length: 60 })
    name!: string

    /** The hex SHA-256 of the secret; the secret itself is never stored. */
    @Column({ name: "secret_sha256", type: "varchar", length: 64 })
    secretSha256!: string

    /** Which of the ten live places the key holds; null once it is revoked or expired. */
    @Column({ name: "slot", type: "smallint", nullable: true })
    slot!: number | null

    /** When the key was made. */
    @Column({ name: "created_at", type: "timestamptz" })
    createdAt!: Date

    /** When a call last used it, to the minute. */
    @Column({ name: "last_used_at", type: "timestamptz", nullable: true })
    lastUsedAt!: Date | null

    /** When the owner revoked it. */
    @Column({ name: "revoked_at", type: "timestamptz", nullable: true })
    revokedAt!: Date | null

    /** When it stops working by itself; null keeps it until revoked. */
    @Column({ name: "expires_at", type: "timestamptz", nullable: true })
    expiresAt!: Date | null
}
