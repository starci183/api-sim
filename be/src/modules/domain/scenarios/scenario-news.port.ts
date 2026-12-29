import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { ScenarioOutcome, ScenarioRunStage, ScenarioStage } from "./scenarios.contracts"

/** The step a run moved on to. */
export interface ScenarioNewsStep {
    /** Its place in the story, the first being 0. */
    readonly index: number
    /** Where it stands. */
    readonly stage: Exclude<ScenarioStage, "waiting">
    /** How long it took; null while it runs. */
    readonly durationMs: ScenarioOutcome["durationMs"]
}

/** A run moved on. No word of the story is in it: who draws it knows the story. */
export interface ScenarioNewsItem {
    /** Says which news it is. */
    readonly type: "scenario"
    /** The id of the run. */
    readonly run: string
    /** The id of the story. */
    readonly scenario: string
    /** The vendor id; empty for a story across vendors. */
    readonly vendor: string
    /** The id of the shop. */
    readonly shop: string
    /** How the run stands. */
    readonly stage: ScenarioRunStage
    /** The step that moved; null when the news is about the run alone. */
    readonly step: ScenarioNewsStep | null
}

/** Who tells the open screens that a run moved on. */
export interface ScenarioNews {
    /** Tells it; it neither waits nor fails. */
    publish(item: ScenarioNewsItem): void
}

/** Token of who tells the open screens. */
export const SCENARIO_NEWS: unique symbol = Symbol("domain.scenarios.news")

/** Injects who tells the open screens. Parameter type: ScenarioNews. */
export const InjectScenarioNews = (): TypedParameterDecorator<ScenarioNews> => injector<ScenarioNews>(SCENARIO_NEWS)

/** Tells nobody: a screen reads the run again. */
export const SILENT_SCENARIO_NEWS: ScenarioNews = { publish: () => undefined }
