import type { DynamicModule, Type } from "@nestjs/common"
import { AuthHttpModule } from "@features/api/auth"
import { ControlHttpModule } from "@features/api/control"

/** The API transports of the app: the sign-in doors and the simulator's control doors under `/_sim`; `starci app add api` registers each generated door here. */
export const apiModules = (): Array<Type<unknown> | DynamicModule> => [
    AuthHttpModule.register({}),
    ControlHttpModule.register({}),
]
