import { EmptyNotice, Link, Section, Stack, SurfaceCard } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { RESULT_TONES, WebhookCard, type WebhookCardWords } from "@/components/composites/WebhookCard"
import type { ReceivedData, ReceivedSlot, SlotLabels, WebhookRow, WebhookView } from "@/modules/types"

/** The words around the webhooks. */
export interface VendorReceivedWords extends WebhookCardWords {
    readonly title: string
    readonly earlier: string
    readonly unsent: string
    readonly log: string
    readonly first: string
    readonly firstHint: string
    readonly silent: string
    readonly silentHint: string
}

/** What the block draws. */
export interface VendorReceivedView {
    readonly words: VendorReceivedWords
    readonly received: ReceivedSlot
    readonly labels: SlotLabels
    readonly logHref: string
    readonly isReplaying: boolean
}

/** What the block reports. */
export interface VendorReceivedActions {
    readonly replay: (id: string) => void
    readonly retry: () => void
}

/** Props for {@link VendorReceivedBase}. */
export type VendorReceivedBaseProps = {
    readonly props: VendorReceivedView
    readonly on: VendorReceivedActions
}

/** A line of nothing, as long as what will stand there. */
const boneLine = (length: number): string => "x".repeat(length)

/** The webhook drawn as bones. */
const BONE: WebhookView = {
    id: "",
    title: boneLine(20),
    caption: boneLine(24),
    result: "open",
    label: boneLine(9),
    measure: boneLine(5),
    failure: null,
    tries: [],
    headers: "content-type\nsignature\ntimestamp",
    body: "one\ntwo\nthree\nfour\nfive\nsix",
    bodyNote: "",
    answer: "one",
    answerNote: "",
    lost: "",
    signedText: "",
}

const PLACEHOLDER: ReceivedData = { latest: BONE, isSilent: false, earlier: [], unsent: [], hasNoAddress: false }

type RowsProps = {
    readonly title: string
    readonly rows: ReadonlyArray<WebhookRow>
    /** True for transfers that went nowhere, which is worth a second look. */
    readonly isUnsent: boolean
    /** The way to the whole log. */
    readonly door: ReactElement
}

/** A short list of webhooks, or of transfers no webhook was made of, with the way to all of them at its foot. */
const Rows = (props: RowsProps): ReactElement => (
    <SurfaceCard label={props.title}>
        <Stack gap="section">
            <Section
                kind="list"
                ariaLabel={props.title}
                empty={null}
                items={props.rows.map((row) => ({
                    id: row.id,
                    title: row.title,
                    description: row.caption,
                    badges: [
                        { label: row.label, tone: props.isUnsent ? "warning" : RESULT_TONES[row.result] },
                    ] as const,
                }))}
            />
            {props.door}
        </Stack>
    </SurfaceCard>
)

type NewestProps = VendorReceivedBaseProps & { readonly data: ReceivedData; readonly isLoading: boolean }

/** The newest webhook, or what stands there before the first one. A vendor without an address has neither. */
const Newest = ({ data, isLoading, props, on }: NewestProps): ReactElement | null => {
    if (data.hasNoAddress) return null
    if (data.latest === null) {
        const { silent, silentHint, first, firstHint } = props.words
        return (
            <Section title={props.words.title}>
                <EmptyNotice
                    frame="card"
                    message={data.isSilent ? silent : first}
                    description={data.isSilent ? silentHint : firstHint}
                />
            </Section>
        )
    }
    return (
        <WebhookCard
            label={props.words.title}
            webhook={data.latest}
            words={props.words}
            isLoading={isLoading}
            isReplaying={props.isReplaying}
            onReplay={on.replay}
        />
    )
}

/** The rows under the newest webhook. Without an address only transfers can stand there, else the webhooks before it. */
const Before = ({ data, props }: Pick<NewestProps, "data" | "props">): ReactElement => {
    const door = <Link href={props.logHref}>{props.words.log}</Link>
    const isUnsent = data.unsent.length > 0
    const rows = isUnsent ? data.unsent : data.earlier
    if (rows.length === 0) return door
    return (
        <Rows title={isUnsent ? props.words.unsent : props.words.earlier} rows={rows} isUnsent={isUnsent} door={door} />
    )
}

const Received = (part: NewestProps): ReactElement => (
    <Stack gap="section">
        <Newest {...part} />
        <Before data={part.data} props={part.props} />
    </Stack>
)

const VendorReceivedView = ({ props, on }: VendorReceivedBaseProps): ReactElement => (
    <SlotView
        slot={props.received}
        placeholder={PLACEHOLDER}
        labels={props.labels}
        onRetry={on.retry}
        render={(data, isLoading) => <Received data={data} isLoading={isLoading} props={props} on={on} />}
    />
)

/** What the app under test really received from this vendor, newest first. */
export const VendorReceivedBase = (props: VendorReceivedBaseProps): ReactElement => <VendorReceivedView {...props} />
