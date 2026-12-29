import { ApiProperty } from "@nestjs/swagger"

/** A key as its owner sees it; never its secret. */
export class McpKeyResponse {
    /** The id, to revoke it by. */
    @ApiProperty({ format: "uuid" }) readonly id!: string
    /** The name the owner gave it. */
    @ApiProperty() readonly name!: string
    /** When it was made. */
    @ApiProperty({ format: "date-time" }) readonly createdAt!: string
    /** When a call last used it, to the minute; null when never. */
    @ApiProperty({ oneOf: [{ type: "string", format: "date-time" }, { type: "null" }] })
    readonly lastUsedAt!: string | null
    /** When it was revoked; null while it works. */
    @ApiProperty({ oneOf: [{ type: "string", format: "date-time" }, { type: "null" }] })
    readonly revokedAt!: string | null
    /** When it stops working by itself; null when it has no end. */
    @ApiProperty({ oneOf: [{ type: "string", format: "date-time" }, { type: "null" }] })
    readonly expiresAt!: string | null
}

/** A key just made: the only answer that holds the key text. */
export class CreatedMcpKeyResponse extends McpKeyResponse {
    /** The full key, `apisim_<id>.<secret>`; shown once, never readable again. */
    @ApiProperty() readonly key!: string
}

/** A page of the caller's keys, the newest first. */
export class McpKeyPageResponse {
    /** The keys. */
    @ApiProperty({ type: [McpKeyResponse] }) readonly items!: ReadonlyArray<McpKeyResponse>
    /** Send as `cursor` for the next page; null on the last. */
    @ApiProperty({ oneOf: [{ type: "string" }, { type: "null" }] }) readonly nextCursor!: string | null
}

/** A plain yes. */
export class McpKeyRevokedResponse {
    /** Always ok. */
    @ApiProperty({ enum: ["ok"] }) readonly status!: "ok"
}
