import type { NestExpressApplication } from "@nestjs/platform-express"
import { NestFactory } from "@nestjs/core"
import { SwaggerModule } from "@nestjs/swagger"
import { SystemClockService } from "@modules/platform/clock"
import { EnvSource } from "@modules/platform/config"
import { applyHttpSecurity } from "@modules/platform/http-security"
import { SystemIds } from "@modules/platform/ids"
import {
    applyCorrelation,
    createJsonLogger,
    createNestLogger,
    drainOutputAtExit,
    LOGGER,
    LoggingLogEvent,
    type Logger,
} from "@modules/platform/logging"
import { actionBodyParser } from "@modules/platform/simulation"
import { AppModule } from "./app.module"
import { readApiEnv } from "./api.env"
import { OPENAPI } from "./openapi"

/** Reads the environment once, composes the app from the parsed options and serves until a shutdown signal. */
const bootstrap = async (): Promise<void> => {
    const env = EnvSource.fromProcess()
    const options = readApiEnv(env)
    // The framework's boot messages are held until the container's logger (Loki too, when configured) takes them over.
    const app = await NestFactory.create<NestExpressApplication>(AppModule.register(options), {
        rawBody: true,
        bufferLogs: true,
        logger: createNestLogger(createJsonLogger(new SystemClockService(), new SystemIds())),
    })
    const logger = app.get<Logger>(LOGGER)
    app.useLogger(createNestLogger(logger))
    // The listener first: the close of the app reaches it only after the workers have drained.
    drainOutputAtExit(logger, () => {
        app.getHttpServer().close()
        return app.close()
    })
    applyCorrelation(app)
    // The web app signs in from its own origin with the refresh cookie, which a browser sends and reads only when the
    // answer allows credentials. It stands first, so it answers the preflight; the origins are the edge policy's own list.
    app.enableCors({ origin: [...options.httpSecurity.allowedOrigins], credentials: true })
    applyHttpSecurity(app, options.httpSecurity, { trustProxy: 1 })
    // A vendor action may carry a picture; every other door keeps the default body limit.
    app.use(actionBodyParser())
    // Serves the OpenAPI document of the rest contract over the head the emit reads (contexts/code/be/transport/openapi.yaml).
    SwaggerModule.setup("docs", app, () => SwaggerModule.createDocument(app, OPENAPI))
    app.enableShutdownHooks()
    // Loopback unless SIM_LISTEN says otherwise: the control doors open without an account.
    await app.listen(options.server.port, options.simulation.listen)
    logger.info(LoggingLogEvent.ServerStarted, {
        service: "api",
        port: options.server.port,
    })
}

bootstrap().catch((error: unknown) => {
    const logger: Logger = createJsonLogger(new SystemClockService(), new SystemIds())
    logger.error(LoggingLogEvent.StartupFailed, error, { service: "api" })
    process.exitCode = 1
})
