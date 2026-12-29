import { Module, type DynamicModule } from "@nestjs/common"
import { FetchHttpClient } from "./fetch-http-client.client"
import { HTTP_CLIENT, HTTP_LISTENER, RAW_SENDER } from "./http.decorators"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./http.module-definition"
import { NodeHttpListener } from "./node-http-listener.adapter"
import { UndiciRawSender } from "./undici-raw-sender.adapter"

@Module({})
/** Provides the HttpClient port backed by `fetch`, the raw sender and the plain HTTP listener. */
export class HttpModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            providers: [
                ...(base.providers ?? []),
                { provide: HTTP_CLIENT, useClass: FetchHttpClient },
                { provide: HTTP_LISTENER, useClass: NodeHttpListener },
                { provide: RAW_SENDER, useClass: UndiciRawSender },
            ],
            exports: [HTTP_CLIENT, HTTP_LISTENER, RAW_SENDER],
        }
    }
}
