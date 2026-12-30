import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import { TIKTOK_SCENARIO_WORDS } from "./messages/tiktok-scenario.messages"
import type { TiktokPlace } from "./tiktok-scenario.contracts"
import {
    isTiktokConnected,
    tiktokFinishes,
    tiktokPublishes,
    tiktokRevokes,
    tiktokTakes,
} from "./tiktok-scenario.policy"
import type { TiktokState } from "./tiktok.contracts"

const { published, rejected, revoked } = TIKTOK_SCENARIO_WORDS

// the story says when TikTok is done, so it must not be done by itself meanwhile
const BY_HAND = { values: { autoFinish: "false" } }

const PUBLISHED: ScenarioAt<TiktokPlace> = {
    id: "tiktok-published",
    vendor: "tiktok",
    title: published.title,
    summary: published.summary,
    customer: "p-an",
    conditions: BY_HAND,
    steps: [
        tiktokPublishes(TIKTOK_SCENARIO_WORDS.sends, TIKTOK_SCENARIO_WORDS.caption),
        { wait: 3000 },
        tiktokFinishes(published.finishes),
        tiktokTakes(published.learns),
    ],
}

const REJECTED: ScenarioAt<TiktokPlace> = {
    id: "tiktok-rejected",
    vendor: "tiktok",
    title: rejected.title,
    summary: rejected.summary,
    customer: "p-an",
    conditions: BY_HAND,
    steps: [
        tiktokPublishes(TIKTOK_SCENARIO_WORDS.sends, TIKTOK_SCENARIO_WORDS.caption),
        { wait: 3000 },
        tiktokFinishes(rejected.fails, "file_format_check_failed"),
        tiktokTakes(rejected.learns),
    ],
}

const REVOKED: ScenarioAt<TiktokPlace> = {
    id: "tiktok-revoked",
    vendor: "tiktok",
    title: revoked.title,
    summary: revoked.summary,
    customer: "p-an",
    steps: [tiktokRevokes(revoked.removes), tiktokTakes(revoked.learns)],
}

/** The stories at TikTok: only what its API carries, which knows neither comments nor messages. */
export const TIKTOK_SCENARIOS: ScenarioBook<TiktokState> = {
    vendor: "tiktok",
    scenarios: [PUBLISHED, REJECTED, REVOKED],
    isConnected: isTiktokConnected,
}
