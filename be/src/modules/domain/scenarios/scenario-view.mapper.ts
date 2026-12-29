import type {
    KeptRun,
    Scenario,
    ScenarioRunView,
    ScenarioStep,
    ScenarioStepView,
    ScenarioView,
} from "./scenarios.contracts"

/** The vendor a step happens at. */
export const vendorOfStep = (scenario: Scenario, step: ScenarioStep): string => step.at ?? scenario.vendor

const toStepView = (scenario: Scenario, step: ScenarioStep): ScenarioStepView => {
    const vendor = vendorOfStep(scenario, step)
    const screen = step.screen ?? null
    if ("wait" in step) return { kind: "wait", vendor, screen, title: step.title ?? null }
    return { kind: "do" in step ? "do" : "expect", vendor, screen, title: step.title }
}

/** A story as a list shows it, without what its steps do. */
export const toScenarioView = (scenario: Scenario): ScenarioView => {
    const steps = scenario.steps.map((step) => toStepView(scenario, step))
    // A pause of a story over several vendors is at none of them.
    const vendors = [...new Set(steps.filter(({ kind }) => kind !== "wait").map(({ vendor }) => vendor))]
    return {
        id: scenario.id,
        vendor: scenario.vendor,
        vendors,
        title: scenario.title,
        summary: scenario.summary,
        steps,
    }
}

/** A run as it is read, a copy that does not move with it. */
export const toRunView = (run: KeptRun): ScenarioRunView => ({
    id: run.id,
    scenario: run.scenario,
    vendor: run.vendor,
    shop: run.shop,
    profile: run.profile,
    speed: run.speed,
    stage: run.stage,
    startedAt: run.startedAt,
    steps: [...run.steps],
})
