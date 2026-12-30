import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { MetaPlace } from "./meta-scenario.contracts"
import { META_SCENARIO_WORDS } from "./messages/meta-scenario.messages"
import { metaAnswersComment, metaComments, metaEdits, metaReplies, metaSays, metaTakes } from "./meta-scenario.policy"

const { comment, instagram, complaint } = META_SCENARIO_WORDS

// The phone turns to the screen the story begins on before anything is written there.
const TURN = { wait: 1500 }

const COMMENT: ScenarioAt<MetaPlace> = {
    id: "meta-comment",
    vendor: "meta",
    title: comment.title,
    summary: comment.summary,
    customer: "p-an",
    steps: [
        TURN,
        metaComments(comment.comments, comment.question),
        metaTakes(comment.takes),
        metaReplies(comment.writes, "messenger", comment.private),
        { wait: 3000 },
        metaSays(comment.asks, "messenger", comment.delivery),
        metaTakes(META_SCENARIO_WORDS.takes),
        metaReplies(comment.replies, "messenger", comment.days),
    ],
}

const INSTAGRAM: ScenarioAt<MetaPlace> = {
    id: "meta-instagram",
    vendor: "meta",
    title: instagram.title,
    summary: instagram.summary,
    customer: "p-chi",
    steps: [
        TURN,
        metaSays(instagram.asks, "instagram", instagram.question),
        metaTakes(META_SCENARIO_WORDS.takes),
        metaReplies(instagram.quotes, "instagram", instagram.price),
        { wait: 2500 },
        metaSays(instagram.keeps, "instagram", instagram.keep),
        metaTakes(META_SCENARIO_WORDS.takes),
        metaReplies(instagram.confirms, "instagram", instagram.kept),
    ],
}

const COMPLAINT: ScenarioAt<MetaPlace> = {
    id: "meta-complaint",
    vendor: "meta",
    title: complaint.title,
    summary: complaint.summary,
    customer: "p-dung",
    steps: [
        TURN,
        metaComments(complaint.complains, complaint.bad),
        metaTakes(complaint.takes),
        metaAnswersComment(complaint.answers, complaint.sorry),
        { wait: 4000 },
        metaEdits(complaint.edits, complaint.better),
        metaTakes(complaint.learns),
    ],
}

/** The stories at Facebook and Instagram. */
export const META_SCENARIOS: ScenarioBook = { vendor: "meta", scenarios: [COMMENT, INSTAGRAM, COMPLAINT] }
