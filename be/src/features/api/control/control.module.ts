import { Module } from "@nestjs/common"
import { CheckHealthHandler } from "./application/check-health.handler"
import { ListActionsHandler } from "./application/list-actions.handler"
import { ListOriginsHandler } from "./application/list-origins.handler"
import { ListVendorsHandler } from "./application/list-vendors.handler"
import { ReadVendorHandler } from "./application/read-vendor.handler"
import { ListProfilesHandler } from "./application/list-profiles.handler"
import { CreateProfileHandler } from "./application/create-profile.handler"
import { UpdateProfileHandler } from "./application/update-profile.handler"
import { DeleteProfileHandler } from "./application/delete-profile.handler"
import { SetAppHandler } from "./application/set-app.handler"
import { SetModeHandler } from "./application/set-mode.handler"
import { SetRetrySpeedHandler } from "./application/set-retry-speed.handler"
import { ResetDataHandler } from "./application/reset-data.handler"
import { ReadClockHandler } from "./application/read-clock.handler"
import { MoveClockHandler } from "./application/move-clock.handler"
import { ReadLogHandler } from "./application/read-log.handler"
import { ReplayDeliveryHandler } from "./application/replay-delivery.handler"
import { RunActionHandler } from "./application/run-action.handler"
import { ConfigurableModuleClass } from "./control.module-definition"

@Module({
    providers: [
        CheckHealthHandler,
        ListActionsHandler,
        ListOriginsHandler,
        ListVendorsHandler,
        ReadVendorHandler,
        ListProfilesHandler,
        CreateProfileHandler,
        UpdateProfileHandler,
        DeleteProfileHandler,
        SetAppHandler,
        SetModeHandler,
        SetRetrySpeedHandler,
        ResetDataHandler,
        ReadClockHandler,
        MoveClockHandler,
        ReadLogHandler,
        ReplayDeliveryHandler,
        RunActionHandler,
    ],
})
/** The application handlers of the control API. */
export class ControlModule extends ConfigurableModuleClass {}
