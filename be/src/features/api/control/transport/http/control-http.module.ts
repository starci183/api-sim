import { Module } from "@nestjs/common"
import { ControlModule } from "../../control.module"
import { CheckHealthController } from "./check-health.controller"
import { ListOriginsController } from "./list-origins.controller"
import { ListVendorsController } from "./list-vendors.controller"
import { ReadVendorController } from "./read-vendor.controller"
import { ListProfilesController } from "./list-profiles.controller"
import { CreateProfileController } from "./create-profile.controller"
import { UpdateProfileController } from "./update-profile.controller"
import { DeleteProfileController } from "./delete-profile.controller"
import { SetAppController } from "./set-app.controller"
import { SetModeController } from "./set-mode.controller"
import { SetRetrySpeedController } from "./set-retry-speed.controller"
import { ResetDataController } from "./reset-data.controller"
import { ReadClockController } from "./read-clock.controller"
import { MoveClockController } from "./move-clock.controller"
import { ReadLogController } from "./read-log.controller"
import { ReplayDeliveryController } from "./replay-delivery.controller"
import { ListActionsController } from "./list-actions.controller"
import { RunActionController } from "./run-action.controller"
import { ConfigurableModuleClass } from "./control-http.module-definition"

@Module({
    imports: [ControlModule.register({})],
    // The action route takes any two segments, so it comes last.
    controllers: [
        CheckHealthController,
        ListOriginsController,
        ListActionsController,
        ListVendorsController,
        ReadVendorController,
        ListProfilesController,
        CreateProfileController,
        UpdateProfileController,
        DeleteProfileController,
        SetAppController,
        SetModeController,
        SetRetrySpeedController,
        ResetDataController,
        ReadClockController,
        MoveClockController,
        ReadLogController,
        ReplayDeliveryController,
        RunActionController,
    ],
})
/** The HTTP doors of the control API, all under `/_sim`. */
export class ControlHttpModule extends ConfigurableModuleClass {}
