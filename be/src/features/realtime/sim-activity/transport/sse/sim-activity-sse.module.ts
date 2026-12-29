import { Module } from "@nestjs/common"
import { SimActivityController } from "./sim-activity.controller"
import { ConfigurableModuleClass } from "./sim-activity-sse.module-definition"

@Module({ controllers: [SimActivityController] })
/** The server-sent-events door of what changes in the simulator. */
export class SimActivitySseModule extends ConfigurableModuleClass {}
