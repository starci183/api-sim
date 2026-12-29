import { DocumentBuilder, type OpenAPIObject } from "@nestjs/swagger"

/** The version of the control API, which its health call answers too. */
export const VERSION = "0.1.0"

/**
 * The head of the api app's OpenAPI document: its title, version and bearer security scheme. main.ts serves the document over it,
 * and `starci app emit` adds the paths and schemas of the app's controllers and writes contracts/api/openapi.json (contexts/code/be/transport/openapi.yaml).
 * Every scheme travels in the `Authorization` header alone: a signed-in user's door reads its bearer access token there, and a
 * `@Credential({ kind })` door's CredentialGuard reads the credential from it and nothing else; one credential acts for exactly one
 * workspace, so a client of two workspaces holds two credentials.
 */
export const OPENAPI: Omit<OpenAPIObject, "paths"> = new DocumentBuilder()
    .setOpenAPIVersion("3.1.0")
    .setTitle("api-sim")
    .setVersion("1.0.0")
    .addBearerAuth()
    .addExtension("x-input-bounds", 1)
    .build()
