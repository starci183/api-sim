import { Module } from "@nestjs/common"
import { ReadSignInOptionsHandler } from "./application/read-sign-in-options.handler"
import { ConfigurableModuleClass } from "./sign-in-options.module-definition"

@Module({
    providers: [ReadSignInOptionsHandler],
})
/** The application handler of the sign-in options. */
export class SignInOptionsModule extends ConfigurableModuleClass {}
