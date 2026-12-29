import { ApiSchema } from "@nestjs/swagger"

@ApiSchema({
    description:
        "A world file: `apiSimWorld` 1, `people`, `pictures` and `shops`. The guide has its form; the service names every mistake of it.",
})
/** A world file, whose every field the service checks and names. */
export class WorldRequest {}
