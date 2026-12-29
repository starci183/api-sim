import { type SimulationOptions } from "./simulation.options"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import { simulationOptionsBase, simulationVendor } from "@tests/fixtures/builders/simulation.builder"
import { HTTP_LISTENER, type HttpListener, type ListeningServer } from "@modules/platform/http"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { SimulationErrorCode } from "./errors/simulation.error"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { VendorListenersService } from "./vendor-listener.service"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorRequestsService } from "./vendor-request.service"

const build = async (listen: string) => {
    const listener = mock<HttpListener>()
    const logger = mock<Logger>()
    const registry = mock<VendorRegistryService>()
    const origins = mock<VendorOriginsService>()
    const server = mock<ListeningServer>({ port: 4911, address: listen })
    registry.all.mockReturnValue([simulationVendor()])
    origins.portFor.mockReturnValue(4911)
    listener.listen.mockResolvedValue(server)
    server.isListening.mockReturnValue(true)
    const moduleRef = await Test.createTestingModule({
        providers: [
            VendorListenersService,
            { provide: SIMULATION_OPTIONS, useValue: builder<SimulationOptions>(simulationOptionsBase)({ listen }) },
            { provide: HTTP_LISTENER, useValue: listener },
            { provide: LOGGER, useValue: logger },
            { provide: VendorRegistryService, useValue: registry },
            { provide: VendorOriginsService, useValue: origins },
            { provide: VendorRequestsService, useValue: mock<VendorRequestsService>() },
        ],
    }).compile()
    return { subject: moduleRef.get(VendorListenersService), listener, logger, server, origins, registry }
}

const open = new AbortController().signal

describe("VendorListeners", () => {
    it("binds this machine only, without a warning, with the 25 MB limit", async () => {
        const { subject, listener, logger, origins } = await build("127.0.0.1")

        await subject.onApplicationBootstrap()

        expect(listener.listen).toHaveBeenCalledWith(
            expect.objectContaining({ host: "127.0.0.1", port: 4911, maxBodyBytes: 26_214_400 }),
        )
        expect(origins.bind).toHaveBeenCalledWith("sample", 4911)
        expect(logger.warn).not.toHaveBeenCalled()
    })

    it("warns loudly for any other address", async () => {
        const { subject, logger } = await build("0.0.0.0")

        await subject.onApplicationBootstrap()

        expect(logger.warn).toHaveBeenCalledWith(
            "platform.simulation.listen.open_to_the_network",
            expect.objectContaining({ listen: "0.0.0.0" }),
        )
    })

    it("opens nothing for a vendor without a port, and is ready without it", async () => {
        const { subject, listener, registry } = await build("127.0.0.1")
        registry.all.mockReturnValue([simulationVendor(), simulationVendor({ id: "keys-only", portOffset: null })])

        await subject.onApplicationBootstrap()

        expect(listener.listen).toHaveBeenCalledTimes(1)
        await expect(subject.assertListening(open)).resolves.toBeUndefined()
    })

    it("is ready only while every port listens, and closes them", async () => {
        const { subject, server } = await build("127.0.0.1")

        await expect(subject.assertListening(open)).rejects.toMatchObject({ code: SimulationErrorCode.NotReady })
        await subject.onApplicationBootstrap()
        await expect(subject.assertListening(open)).resolves.toBeUndefined()
        await subject.onModuleDestroy()

        expect(server.close).toHaveBeenCalled()
    })
})
