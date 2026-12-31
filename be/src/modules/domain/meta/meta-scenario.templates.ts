import { perTrade, type ScenarioAt, type ScenarioBook } from "@modules/domain/scenarios"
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
        metaComments(
            comment.comments,
            perTrade(comment.question.goods, comment.question.hotel, comment.question.dealer),
        ),
        metaTakes(comment.takes),
        metaReplies(
            comment.writes,
            "messenger",
            perTrade(comment.private.goods, comment.private.hotel, comment.private.dealer),
        ),
        { wait: 3000 },
        metaSays(
            comment.asks,
            "messenger",
            perTrade(comment.delivery.goods, comment.delivery.hotel, comment.delivery.dealer),
        ),
        metaTakes(META_SCENARIO_WORDS.takes),
        metaReplies(
            comment.replies,
            "messenger",
            perTrade(comment.days.goods, comment.days.hotel, comment.days.dealer),
        ),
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
        metaSays(
            instagram.asks,
            "instagram",
            perTrade(instagram.question.goods, instagram.question.hotel, instagram.question.dealer),
        ),
        metaTakes(META_SCENARIO_WORDS.takes),
        metaReplies(
            instagram.quotes,
            "instagram",
            perTrade(instagram.price.goods, instagram.price.hotel, instagram.price.dealer),
        ),
        { wait: 2500 },
        metaSays(
            instagram.keeps,
            "instagram",
            perTrade(instagram.keep.goods, instagram.keep.hotel, instagram.keep.dealer),
        ),
        metaTakes(META_SCENARIO_WORDS.takes),
        metaReplies(
            instagram.confirms,
            "instagram",
            perTrade(instagram.kept.goods, instagram.kept.hotel, instagram.kept.dealer),
        ),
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
        metaComments(complaint.complains, perTrade(complaint.bad.goods, complaint.bad.hotel, complaint.bad.dealer)),
        metaTakes(complaint.takes),
        metaAnswersComment(
            complaint.answers,
            perTrade(complaint.sorry.goods, complaint.sorry.hotel, complaint.sorry.dealer),
        ),
        { wait: 4000 },
        metaEdits(complaint.edits, perTrade(complaint.better.goods, complaint.better.hotel, complaint.better.dealer)),
        metaTakes(complaint.learns),
    ],
}

/** The stories at Facebook and Instagram. */
export const META_SCENARIOS: ScenarioBook = { vendor: "meta", scenarios: [COMMENT, INSTAGRAM, COMPLAINT] }
