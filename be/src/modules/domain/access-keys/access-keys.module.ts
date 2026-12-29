import { Module, type DynamicModule } from "@nestjs/common"
import { AccessKeysService } from "./access-keys.service"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./access-keys.module-definition"

@Module({})
/** The access keys of people; identity runs the authenticator of this capability over them. */
export class AccessKeysModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return { ...base, providers: [...(base.providers ?? []), AccessKeysService], exports: [AccessKeysService] }
    }
}
