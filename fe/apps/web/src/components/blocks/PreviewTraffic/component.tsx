import {
    Alert,
    Avatar,
    Button,
    Cluster,
    CodeBlock,
    EmptyNotice,
    ListBox,
    Section,
    Stack,
    Text,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { DataSlot, SlotLabels, TrafficChosen, TrafficFailure, TrafficRow } from "@/modules/types"

/** The words around the lines. */
export interface PreviewTrafficWords {
    readonly title: string
    readonly empty: string
    readonly emptyHint: string
    readonly replay: string
    readonly log: string
    readonly copy: string
    readonly copied: string
    readonly copyError: string
}

/** What stands beside the phone on the side of the app. */
export interface PreviewTrafficView {
    readonly words: PreviewTrafficWords
    readonly rows: DataSlot<ReadonlyArray<TrafficRow>>
    readonly labels: SlotLabels
    readonly chosenId: string
    readonly chosen: TrafficChosen | null
    readonly broken: TrafficFailure | null
    readonly isReplaying: boolean
    /** A phone says the failure before the people, so the two are drawn apart; both together where left out. */
    readonly part: "failure" | "list" | undefined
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
    answer: "xxxxxxxxxx",
    isFailure: false,
}))

/** The person of a line, or the vendor where lines of several stand together. */
const leadingOf = (row: TrafficRow) => {
    if (row.person !== undefined) {
        return { leading: <Avatar name={row.person.name} tone={row.person.tone} isDecorative /> }
    }
    return row.vendor === undefined ? {} : { leading: <VendorLogo vendor={row.vendor} /> }
}

type RowsProps = PreviewTrafficBaseProps & { readonly rows: ReadonlyArray<TrafficRow>; readonly isLoading: boolean }

const Rows = ({ rows, isLoading, props, on }: RowsProps): ReactElement =>
    rows.length === 0 ? (
        <EmptyNotice message={props.words.empty} description={props.words.emptyHint} />
    ) : (
        <ListBox
            label={props.words.title}
            inset="panel"
            selectionMode="single"
            selectionIndicator="none"
            isLoading={isLoading}
            items={rows.map((row) => ({
                id: row.id,
                label: row.title,
                description: (
                    <Text as="span" role="caption" tone={row.isFailure ? "danger" : "muted"}>
                        {row.answer}
                    </Text>
                ),
                ...leadingOf(row),
                ...(row.time === ""
                    ? {}
                    : {
                          meta: (
                              <Text as="span" role="caption" tone="muted">
                                  {row.time}
                              </Text>
                          ),
                      }),
            }))}
            selectedIds={[props.chosenId]}
            onSelectionChange={([id]) => (id === undefined ? undefined : on.choose(id))}
        />
    )

type ChosenProps = PreviewTrafficBaseProps & { readonly chosen: TrafficChosen }

/** The line that is looked at: the answer, the way to the log, then what came back and what was sent. */
const Chosen = ({ chosen, props, on }: ChosenProps): ReactElement => {
    const labels = { copy: props.words.copy, copied: props.words.copied, copyError: props.words.copyError }
    return (
        <Stack gap="row">
            <Cluster gap="inline" justify="between">
                <Stack gap="identity">
                    <Text role="title.section">{chosen.title}</Text>
                    {chosen.note === "" ? null : (
                        <Text role="caption" tone="muted">
                            {chosen.note}
                        </Text>
                    )}
                </Stack>
                <Cluster gap="identity">
                    {chosen.replayId === "" ? null : (
                        <Button isPending={props.isReplaying} onPress={() => on.replay(chosen.replayId)}>
                            {props.words.replay}
                        </Button>
                    )}
                    <Button href={chosen.href}>{props.words.log}</Button>
                </Cluster>
            </Cluster>
            {chosen.blocks.map((block) => (
                <CodeBlock
                    key={block.id}
                    title={block.title}
                    code={block.code}
                    language={block.language}
                    labels={labels}
                    maxLines={20}
                    lineNumbers={false}
                />
            ))}
        </Stack>
    )
}

/** The newest webhook the app failed, said once over the lines, with the one act that sends it again. */
const Failure = ({ props, on }: PreviewTrafficBaseProps): ReactElement | null => {
    const { broken } = props
    if (broken === null) return null
    return (
        <Alert
            tone="negative"
            urgency="polite"
            title={broken.title}
            description={broken.description}
            action={{ label: props.words.replay, onAction: () => on.replay(broken.replayId) }}
        />
    )
}

const Lines = (props: PreviewTrafficBaseProps): ReactElement => (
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
        {props.props.chosen === null ? null : <Chosen chosen={props.props.chosen} {...props} />}
    </Stack>
)

/** What the app under test received and sent: what is broken now, the lines newest first, and the line looked at. */
export const PreviewTrafficBase = (props: PreviewTrafficBaseProps): ReactElement | null => {
    const { part, broken } = props.props
    if (part === "failure") return broken === null ? null : <Failure {...props} />
    if (part === "list") return <Lines {...props} />
    return (
        <Stack gap="section">
            <Failure {...props} />
            <Lines {...props} />
        </Stack>
    )
}
