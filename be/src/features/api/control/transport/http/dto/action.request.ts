import { ApiSchema } from "@nestjs/swagger"

@ApiSchema({ description: "The input of an action: a JSON object the vendor's action checks itself." })
/** The input of an action, whose fields each vendor action states. */
export class ActionRequest {}
