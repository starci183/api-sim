import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { ERRORS_SERVICE, type ErrorsService } from "@modules/platform/errors"
import { REQUEST_LOCALE, type RequestLocale } from "@modules/platform/i18n"
import {
    CONTROL_ACTION,
    CONTROL_PROFILE,
    CONTROL_SETUP,
    CONTROL_VIEW,
    type ControlActionService,
    type ControlProfileService,
    type ControlSetupService,
    type ControlViewService,
} from "@modules/platform/simulation"
import { SCENARIOS, type ScenarioRunView, type ScenariosService } from "@modules/domain/scenarios"
import { McpKeyScopeService } from "./mcp-key-scope.service"
import { MCP_TEXT_MAX } from "./mcp-result.mapper"
import { McpShopToolsService } from "./mcp-shop-tools.service"
import { McpToolsService } from "./mcp-tools.service"
import { OPERATOR } from "@tests/fixtures/builders/simulation.builder"

/** A run that has just begun. */
const KEY = { id: "person", accessKeyId: "key-1" }

const PLAYED: ScenarioRunView = {
    id: "run-1",
    scenario: "",
    vendor: "zalo",
    shop: "",
    profile: "",
    speed: 1,
    stage: "playing",
    startedAt: "2026-01-15T03:00:00.000Z",
    steps: [],
}

const build = async () => {
    const view = mock<ControlViewService>()
    const setup = mock<ControlSetupService>()
    const actions = mock<ControlActionService>()
    const profiles = mock<ControlProfileService>()
    const shops = mock<McpShopToolsService>()
    shops.tools.mockReturnValue([])
    const scope = mock<McpKeyScopeService>()
    const scenarios = mock<ScenariosService>()
    const errors = mock<ErrorsService>()
    errors.describe.mockReturnValue({ code: "ERRORS_INTERNAL", kind: "internal", status: 500, params: {} })
    errors.text.mockReturnValue("Something went wrong.")
    const locale = mock<RequestLocale>()
    locale.of.mockReturnValue("en")
    const moduleRef = await Test.createTestingModule({
        providers: [
            McpToolsService,
            { provide: CONTROL_VIEW, useValue: view },
            { provide: CONTROL_SETUP, useValue: setup },
            { provide: CONTROL_ACTION, useValue: actions },
            { provide: CONTROL_PROFILE, useValue: profiles },
            { provide: McpShopToolsService, useValue: shops },
            { provide: McpKeyScopeService, useValue: scope },
            { provide: SCENARIOS, useValue: scenarios },
            { provide: ERRORS_SERVICE, useValue: errors },
            { provide: REQUEST_LOCALE, useValue: locale },
        ],
    }).compile()
    const service = moduleRef.get(McpToolsService)
    const tools = service.tools("en", OPERATOR)
    const run = (name: string, input: unknown) => tools.find((one) => one.name === name)?.run(input)
    return { service, tools, run, view, setup, actions, scenarios, scope }
}

describe("McpToolsService.tools", () => {
    it("says of every tool whether it reads or destroys", async () => {
        const { tools } = await build()

        const marked = (hint: "readOnlyHint" | "destructiveHint") =>
            tools.filter((tool) => tool.annotations[hint]).map((tool) => tool.name)

        expect(marked("readOnlyHint")).toEqual([
            "list_vendors",
            "get_vendor",
            "get_origins",
            "list_actions",
            "read_log",
            "read_clock",
            "list_profiles",
            "list_scenarios",
            "read_scenario_run",
        ])
        expect(marked("destructiveHint")).toEqual(["reset_data"])
    })

    it("cuts a long text and says so", async () => {
        const { run, setup } = await build()
        setup.time.mockResolvedValue({ now: "x".repeat(MCP_TEXT_MAX + 5), offsetMs: 0 })

        const answer = await run("read_clock", {})

        expect(answer?.text).toContain("[cut: 5 more characters]")
    })

    it("asks for twenty lines of the log when no limit is given", async () => {
        const { run, view } = await build()
        view.lines.mockResolvedValue({ run: "run-1", entries: [], last: 0 })

        await run("read_log", {})

        expect(view.lines).toHaveBeenCalledWith({ limit: 20 })
    })

    it("passes the search and the failures of read_log on", async () => {
        const { run, view } = await build()
        view.lines.mockResolvedValue({ run: "run-1", entries: [], last: 0 })

        await run("read_log", { q: "orders", failed: true })

        expect(view.lines).toHaveBeenCalledWith({ q: "orders", failed: true, limit: 20 })
    })

    it("runs an action at the shop it names, and at the first shop when it names none", async () => {
        const { run, actions } = await build()
        actions.run.mockResolvedValue({ deliveryIds: [], result: null })

        await run("run_action", { vendor: "sepay", action: "transfers", shop: "second", account: "0000777701" })
        await run("run_action", { vendor: "sepay", action: "transfers" })

        expect(actions.run.mock.calls.map(([, , , choice]) => choice)).toEqual([
            { shop: "second", account: "0000777701" },
            { shop: undefined, account: undefined },
        ])
    })

    it("resets one shop when it is named", async () => {
        const { run, setup } = await build()

        await run("reset_data", { shop: "second" })

        expect(setup.reset).toHaveBeenCalledWith({ shop: "second" })
    })

    it("says nothing internal of an unexpected failure", async () => {
        const { run, setup } = await build()
        setup.time.mockRejectedValue(new Error("secret path /var/data"))

        const answer = await run("read_clock", {})

        expect(answer?.isError).toBe(true)
        expect(answer?.text).not.toContain("/var/data")
    })
})

describe("McpToolsService.tools, an access key", () => {
    it("runs a tool of an access key with what the scope admits, and a person's call as it came", async () => {
        const { service, run, setup, scope } = await build()
        scope.admit.mockResolvedValue({ shop: "its-own" })
        const keyed = service.tools("en", KEY).find((tool) => tool.name === "reset_data")

        await keyed?.run({})
        await run("reset_data", {})

        expect(scope.admit.mock.calls).toEqual([["reset_data", {}, KEY]])
        expect(setup.reset.mock.calls).toEqual([[{ shop: "its-own" }], [{}]])
    })
})

describe("McpToolsService.tools, the stories", () => {
    it("plays a story at the shop, with the person and the speed that were asked for", async () => {
        const { run, scenarios } = await build()
        scenarios.start.mockImplementation((asked) =>
            Promise.resolve({ ...PLAYED, ...asked, shop: asked.shop ?? "", profile: asked.profile ?? "", speed: 3 }),
        )

        const answer = await run("play_scenario", { scenario: "zalo-order", shop: "s-2", profile: "p-chi", speed: 3 })

        expect(answer?.isError).toBe(false)
        expect(answer?.text).toMatch(/"scenario": ?"zalo-order".*"shop": ?"s-2".*"profile": ?"p-chi".*"speed": ?3/s)
    })
})
