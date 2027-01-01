import type { EnvSource } from "@modules/platform/config"
import { hostList, listenAddress, LOOPBACK_ADDRESS } from "./listen.policy"
import { operatorsOf } from "./operators.policy"
import type { SimulationOptions } from "./simulation.options"

const DEFAULT_VENDOR_BASE_PORT = 4911
const DEFAULT_UI_ORIGIN = "http://127.0.0.1:4900"
const SLOW_DELAY_MS = 10_000
const SAVE_DELAY_MS = 300

/** The part of the options the environment decides. */
export type SimulationEnvOptions = Omit<SimulationOptions, "vendors" | "version">

/** Reads the `SIM_*` keys; every one has a default, so one command runs the simulator. */
export const parseSimulationConfig = (env: EnvSource, defaultDataDir: string): SimulationEnvOptions => {
    const vendorDomain = env.optionalDomain("SIM_VENDOR_DOMAIN")
    return {
        ...(vendorDomain === undefined ? {} : { vendorDomain }),
        listen: listenAddress(env.optional("SIM_LISTEN")),
        publicHost: env.optional("SIM_PUBLIC_HOST") ?? LOOPBACK_ADDRESS,
        controlHosts: hostList(env.optional("SIM_CONTROL_HOSTS")),
        vendorBasePort: env.int("SIM_VENDOR_BASE_PORT", DEFAULT_VENDOR_BASE_PORT),
        dataDir: env.optional("SIM_DATA_DIR") ?? defaultDataDir,
        uiOrigin: env.optional("SIM_UI_ORIGIN") ?? DEFAULT_UI_ORIGIN,
        operators: operatorsOf(env.optional("SIM_OPERATORS")),
        webhookHosts: hostList(env.optional("SIM_WEBHOOK_HOSTS")),
        slowDelayMs: SLOW_DELAY_MS,
        saveDelayMs: SAVE_DELAY_MS,
    }
}
