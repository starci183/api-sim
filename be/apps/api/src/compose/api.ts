import type { DynamicModule, Type } from "@nestjs/common"
import { AuthHttpModule } from "@features/api/auth"
import { ControlHttpModule } from "@features/api/control"
import { McpHttpModule } from "@features/api/mcp"
import { McpKeysHttpModule } from "@features/api/mcp-keys"
import { ScenariosHttpModule } from "@features/api/scenarios"
import { SignInOptionsHttpModule } from "@features/api/sign-in-options"

/** The API transports of the app: the sign-in doors and the simulator's control doors under `/_sim`; `starci app add api` registers each generated door here. */
export const apiModules = (): Array<Type<unknown> | DynamicModule> => [
    AuthHttpModule.register({}),
    ControlHttpModule.register({}),
    McpHttpModule.register({}),
    McpKeysHttpModule.register({}),
    ScenariosHttpModule.register({}),
    SignInOptionsHttpModule.register({}),
]
