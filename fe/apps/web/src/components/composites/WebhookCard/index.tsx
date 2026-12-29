import {
    Alert,
    Badge,
    Cluster,
    CodeBlock,
    Disclosure,
    Section,
    Stack,
    SurfaceCard,
    Text,
    type BadgeTone,
    type CodeBlockLabels,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { WebhookResult, WebhookView } from "@/modules/types"

/** The names of the parts of a webhook. */
export interface WebhookCardWords {
    readonly tries: string
    readonly headers: string
    readonly body: string
    readonly answer: string
    readonly signed: string
    readonly resend: string
    readonly sending: string
    readonly code: Partial<CodeBlockLabels>
}

/** One webhook with everything that travelled. */
type WebhookCardProps = {
    /** The name of the region, above the card. */
    readonly label: string
    readonly webhook: WebhookView
    readonly words: WebhookCardWords
    readonly isLoading: boolean
    readonly isReplaying: boolean
    readonly onReplay: (id: string) => void
}

/** The colour of a result; its words stand on the badge. */
export const RESULT_TONES: Readonly<Record<WebhookResult, BadgeTone>> = {
    accepted: "success",
    refused: "danger",
    open: "neutral",
}

type RawProps = {
    readonly title: string
    readonly code: string
    readonly note: string
    readonly isLoading: boolean
}

/** One text as it travelled, under its name, or why there is none. */
const Raw = (props: RawProps): ReactElement | null => {
    if (props.code === "" && props.note === "") return null
    return (
        <Stack gap="inline">
            {props.title === "" ? null : (
                <Text role="caption" tone="muted">
                    {props.title}
                </Text>
            )}
            {props.code === "" ? null : (
                <CodeBlock
                    code={props.code}
                    label={props.title}
                    lineNumbers={false}
                    copyable={false}
                    isLoading={props.isLoading}
                />
            )}
            {props.note === "" ? null : (
                <Text role="caption" tone="muted">
                    {props.note}
                </Text>
            )}
        </Stack>
    )
}

type HeadProps = { readonly webhook: WebhookView; readonly isLoading: boolean }

const Head = ({ webhook, isLoading }: HeadProps): ReactElement => (
    <Cluster gap="row" justify="between" align="start">
        <Stack gap="identity">
            <Text role="title.section" isLoading={isLoading}>
                {webhook.title}
            </Text>
            <Text role="caption" tone="muted" isLoading={isLoading}>
                {webhook.caption}
            </Text>
        </Stack>
        <Cluster gap="inline" align="center">
            <Badge tone={RESULT_TONES[webhook.result]} isLoading={isLoading}>
                {webhook.label}
            </Badge>
            <Text as="span" role="caption" tone="muted" tabular isLoading={isLoading}>
                {webhook.measure}
            </Text>
        </Cluster>
    </Cluster>
)

type FailureProps = {
    readonly webhook: WebhookView
    readonly words: WebhookCardWords
    readonly isReplaying: boolean
    readonly onReplay: (id: string) => void
}

/** Why the app did not take it, and sending it again now. */
const Failure = ({ webhook, words, isReplaying, onReplay }: FailureProps): ReactElement | null =>
    webhook.failure === null ? null : (
        <Alert
            tone="negative"
            title={webhook.failure.title}
            description={webhook.failure.description}
            secondaryAction={{
                label: isReplaying ? words.sending : words.resend,
                onAction: () => onReplay(webhook.id),
            }}
        />
    )

type TriesProps = { readonly webhook: WebhookView; readonly words: WebhookCardWords }

/** Every try with its answer and its time. */
const Tries = ({ webhook, words }: TriesProps): ReactElement | null =>
    webhook.tries.length === 0 ? null : (
        <Section
            kind="list"
            ariaLabel={words.tries}
            empty={null}
            items={webhook.tries.map((each) => ({
                id: each.id,
                title: each.title,
                badges: [{ label: each.label, tone: RESULT_TONES[each.result] }] as const,
                ...(each.duration === "" ? {} : { meta: { text: each.duration } }),
            }))}
        />
    )

type TravelledProps = TriesProps & { readonly isLoading: boolean }

/** What travelled both ways; after a failure the answer comes first, since it says what to mend. */
const Travelled = ({ webhook, words, isLoading }: TravelledProps): ReactElement => {
    const answer = <Raw title={words.answer} code={webhook.answer} note={webhook.answerNote} isLoading={isLoading} />
    const isFailed = webhook.failure !== null
    return (
        <Stack gap="row">
            {isFailed ? answer : null}
            <Raw title={words.headers} code={webhook.headers} note={webhook.lost} isLoading={isLoading} />
            <Raw
                title={webhook.body === "" ? "" : words.body}
                code={webhook.body}
                note={webhook.bodyNote}
                isLoading={isLoading}
            />
            {isFailed ? null : answer}
        </Stack>
    )
}

/** The newest webhook: how it ended, each try, what the vendor sent and what the app answered. */
export const WebhookCard = (props: WebhookCardProps): ReactElement => (
    <SurfaceCard label={props.label}>
        <Stack gap="section">
            <Stack gap="row">
                <Head webhook={props.webhook} isLoading={props.isLoading} />
                <Failure
                    webhook={props.webhook}
                    words={props.words}
                    isReplaying={props.isReplaying}
                    onReplay={props.onReplay}
                />
            </Stack>
            <Tries webhook={props.webhook} words={props.words} />
            <Travelled webhook={props.webhook} words={props.words} isLoading={props.isLoading} />
            {props.webhook.signedText === "" ? null : (
                <Disclosure
                    kind="quiet"
                    title={props.words.signed}
                    body={
                        <CodeBlock
                            code={props.webhook.signedText}
                            label={props.words.signed}
                            lineNumbers={false}
                            labels={props.words.code}
                        />
                    }
                />
            )}
        </Stack>
    </SurfaceCard>
)
