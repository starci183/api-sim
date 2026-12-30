import {
    Badge,
    Button,
    Cluster,
    DescriptionList,
    EmptyNotice,
    ListBox,
    Section,
    Stack,
    Text,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { DataSlot, LogDetailView, SlotLabels, TrafficRow } from "@/modules/types"

/** The words around the lines. */
export interface PreviewTrafficWords {
    readonly title: string
    readonly empty: string
    readonly emptyHint: string
    readonly chosen: string
    readonly replay: string
    readonly content: string
}

/** What stands beside the phone on the side of the app. */
export interface PreviewTrafficView {
    readonly words: PreviewTrafficWords
    readonly rows: DataSlot<ReadonlyArray<TrafficRow>>
    readonly labels: SlotLabels
    readonly chosenId: string
    readonly detail: LogDetailView | null
    /** The log with this line open: its headers, its body and its answer. */
    readonly contentHref: string
    readonly isReplaying: boolean
}

/** What it reports. */
export interface PreviewTrafficActions {
    readonly choose: (id: string) => void
    readonly replay: (id: string) => void
    readonly retry: () => void
}

/** Props for {@link PreviewTrafficBase}. */
export type PreviewTrafficBaseProps = { readonly props: PreviewTrafficView; readonly on: PreviewTrafficActions }

/** The lines drawn as bones. */
const BONES: ReadonlyArray<TrafficRow> = ["one", "two", "three"].map((id) => ({
    id,
    title: id.padEnd(18, "x"),
    time: "00:00:00",
    label: "200",
    isFailure: false,
    isSending: false,
}))

/** A webhook on its way, and an answer the app did not write, are neither a success nor a failure of the app. */
const toneOf = (row: TrafficRow) => {
    if (row.isSending === true || row.isSample === true) return "neutral"
    return row.isFailure ? "danger" : "success"
}

type RowsProps = PreviewTrafficBaseProps & { readonly rows: ReadonlyArray<TrafficRow>; readonly isLoading: boolean }

const Rows = ({ rows, isLoading, props, on }: RowsProps): ReactElement =>
    rows.length === 0 ? (
        <EmptyNotice message={props.words.empty} description={props.words.emptyHint} />
    ) : (
        <ListBox
            label={props.words.title}
            inset="panel"
            size="sm"
            selectionMode="single"
            selectionIndicator="none"
            isLoading={isLoading}
            items={rows.map((row) => ({
                id: row.id,
                label: row.title,
                description: row.time,
                ...(row.vendor === undefined ? {} : { leading: <VendorLogo vendor={row.vendor} /> }),
                trailing: <Badge tone={toneOf(row)}>{row.label}</Badge>,
            }))}
            selectedIds={[props.chosenId]}
            onSelectionChange={([id]) => (id === undefined ? undefined : on.choose(id))}
        />
    )

type ChosenProps = PreviewTrafficBaseProps & { readonly detail: LogDetailView }

/** The line that is looked at: what happened, its figures, and sending it again. */
const Chosen = ({ detail, props, on }: ChosenProps): ReactElement => (
    <Section title={props.words.chosen}>
        <Stack gap="inline">
            <Text>{detail.verdict}</Text>
            <DescriptionList items={detail.facts} />
            <Cluster gap="identity">
                {detail.replayId === "" ? null : (
                    <Button isPending={props.isReplaying} onPress={() => on.replay(detail.replayId)}>
                        {props.words.replay}
                    </Button>
                )}
                <Button href={props.contentHref}>{props.words.content}</Button>
            </Cluster>
        </Stack>
    </Section>
)

/** What the app under test received and sent, the newest first, and the line that is looked at. */
export const PreviewTrafficBase = (props: PreviewTrafficBaseProps): ReactElement => (
    <Stack gap="section">
        <Section title={props.props.words.title}>
            <SlotView
                slot={props.props.rows}
                placeholder={BONES}
                labels={props.props.labels}
                onRetry={props.on.retry}
                render={(rows, isLoading) => <Rows rows={rows} isLoading={isLoading} {...props} />}
            />
        </Section>
        {props.props.detail === null ? null : <Chosen detail={props.props.detail} {...props} />}
    </Stack>
)
