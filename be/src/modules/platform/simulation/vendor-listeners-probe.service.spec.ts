import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { REQUIRED_PROBES, type RequiredProbesService } from "@modules/platform/http-security"
import { VendorListenersProbeService } from "./vendor-listeners-probe.service"
import { VendorListenersService } from "./vendor-listener.service"

const build = async () => {
    const listeners = mock<VendorListenersService>()
    const required = mock<RequiredProbesService>()
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorListenersProbeService,
            { provide: VendorListenersService, useValue: listeners },
            { provide: REQUIRED_PROBES, useValue: required },
        ],
    }).compile()
    return { probe: moduleRef.get(VendorListenersProbeService), listeners, required }
}

describe("VendorListenersProbeService", () => {
    it("joins the required dependencies of readiness", async () => {
        const { probe, required } = await build()

        probe.onModuleInit()

        expect(required.add).toHaveBeenCalledWith(probe)
    })

    it("rejects while a vendor port does not listen", async () => {
        const { probe, listeners } = await build()
        listeners.assertListening.mockRejectedValue(new Error("closed"))

        await expect(probe.probe()).rejects.toThrow("closed")
    })
})
