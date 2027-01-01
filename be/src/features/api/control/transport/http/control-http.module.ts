import { Module } from "@nestjs/common"
import { ControlModule } from "../../control.module"
import { CheckHealthController } from "./check-health.controller"
import { ReadViewerController } from "./read-viewer.controller"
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
import { ListShopsController } from "./list-shops.controller"
import { CreateShopController } from "./create-shop.controller"
import { UpdateShopController } from "./update-shop.controller"
import { DeleteShopController } from "./delete-shop.controller"
import { ReadPictureController } from "./read-picture.controller"
import { ReadWorldController } from "./read-world.controller"
import { LoadWorldController } from "./load-world.controller"
import { RestoreSampleController } from "./restore-sample.controller"
import { ReplayDeliveryController } from "./replay-delivery.controller"
import { ListActionsController } from "./list-actions.controller"
import { RunActionController } from "./run-action.controller"
import { ConfigurableModuleClass } from "./control-http.module-definition"

@Module({
    imports: [ControlModule.register({})],
    // The action route takes any two segments, so it comes last.
    controllers: [
        CheckHealthController,
        ReadViewerController,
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
        ListShopsController,
        CreateShopController,
        UpdateShopController,
        DeleteShopController,
        ReadPictureController,
        ReadWorldController,
        LoadWorldController,
        RestoreSampleController,
        ReplayDeliveryController,
        RunActionController,
    ],
})
/** The HTTP doors of the control API, all under `/_sim`. */
export class ControlHttpModule extends ConfigurableModuleClass {}
