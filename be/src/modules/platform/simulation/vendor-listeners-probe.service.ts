import { Injectable, type OnModuleInit } from "@nestjs/common"
import { InjectRequiredProbes, type RequiredProbe, type RequiredProbesService } from "@modules/platform/http-security"
import { VendorListenersService } from "./vendor-listener.service"

const DEADLINE_MS = 500

@Injectable()
/** The vendor ports as a required dependency of readiness: they add themselves at boot. */
export class VendorListenersProbeService implements RequiredProbe, OnModuleInit {
    constructor(
        private readonly listeners: VendorListenersService,
        @InjectRequiredProbes() private readonly required: RequiredProbesService,
    ) {}

    /** Adds the vendor ports to the dependencies readiness waits for. */
    onModuleInit(): void {
        this.required.add(this)
    }

    /** Resolves while every vendor port accepts connections. */
    probe(): Promise<void> {
        return this.listeners.assertListening(AbortSignal.timeout(DEADLINE_MS))
    }
}
