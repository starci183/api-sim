import { Module, type DynamicModule } from "@nestjs/common"
import { SIGNUP_ACCESS_RULES } from "./signup-access.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./signup-access.module-definition"
import { SignupAdmissionService } from "./signup-admission.service"
import { SignupGuard } from "./signup.guard"
import { SignInOptionsService } from "./sign-in-options.service"

@Module({})
/** Who may create an account: the app registers its guard after the guards of the edge. */
export class SignupAccessModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [
                ...(base.providers ?? []),
                {
                    provide: SIGNUP_ACCESS_RULES,
                    useValue: { allowlist: options.allowlist ?? null, google: options.google ?? false },
                },
                SignupAdmissionService,
                SignupGuard,
                SignInOptionsService,
            ],
            exports: [SIGNUP_ACCESS_RULES, SignupAdmissionService, SignupGuard, SignInOptionsService],
        }
    }
}
