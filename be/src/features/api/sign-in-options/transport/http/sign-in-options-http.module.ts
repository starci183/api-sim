import { Module } from "@nestjs/common"
import { SignInOptionsModule } from "../../sign-in-options.module"
import { ReadSignInOptionsController } from "./read-sign-in-options.controller"
import { ConfigurableModuleClass } from "./sign-in-options-http.module-definition"

@Module({
    imports: [SignInOptionsModule.register({})],
    controllers: [ReadSignInOptionsController],
})
/** The HTTP doors of sign-in-options. */
export class SignInOptionsHttpModule extends ConfigurableModuleClass {}
