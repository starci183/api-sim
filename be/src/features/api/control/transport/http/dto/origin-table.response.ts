import { ApiSchema } from "@nestjs/swagger"

@ApiSchema({ description: "Every real host a vendor replaces, as keys, and the local origin that replaces it." })
/** The table of replaced hosts, one property per real host. */
export class OriginTableResponse {}
