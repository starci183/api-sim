import {
    Button,
    Cluster,
    Grid,
    IconButton,
    Section,
    Stack,
    Stepper,
    SurfaceCard,
    Tabs,
    Text,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type {
    DataSlot,
    SlotLabels,
    StoryGroup,
    StoryRow,
    StoryRunView,
    StorySpeed,
    StoryStepView,
} from "@/modules/types"

/** The words around the stories. */
export interface DemoStoriesWords {
    readonly title: string
    readonly speed: string
    readonly speeds: Readonly<Record<StorySpeed, string>>
    readonly stop: string
    readonly again: string
    readonly back: string
    /** How each stage of a step is read out. */
    readonly states: Readonly<Record<StoryStepView["state"], string>>
}

/** What the block draws. */
export interface DemoStoriesView {
    readonly words: DemoStoriesWords
    readonly groups: DataSlot<ReadonlyArray<StoryGroup>>
    readonly labels: SlotLabels
    readonly run: StoryRunView | null
    readonly speed: StorySpeed
    /** Something is on its way: the next press waits for it. */
    readonly isPending: boolean
    /** Every vendor's stories, on a page of their own: the lists stay under the run. */
    readonly isEvery: boolean
    /** Only the run, or only the list, where something else stands between them. */
    readonly part: "run" | "list" | "both"
}

/** What it reports. */
export interface DemoStoriesActions {
    readonly play: (story: string) => void
    readonly stop: () => void
    readonly again: () => void
    readonly back: () => void
    readonly speed: (speed: StorySpeed) => void
    readonly retry: () => void
}

/** Props for {@link DemoStoriesBase}. */
export type DemoStoriesBaseProps = { readonly props: DemoStoriesView; readonly on: DemoStoriesActions }

/** The lists drawn as bones. */
const BONES: ReadonlyArray<StoryGroup> = [
    {
        id: "waiting",
        title: "",
        vendor: null,
        rows: ["one", "two", "three"].map((id) => ({ id, title: id.padEnd(24, "x"), length: "0", play: "" })),
    },
]

type GroupProps = DemoStoriesBaseProps & {
    readonly group: StoryGroup
    readonly isFirst: boolean
    readonly isLoading: boolean
}

/** The stories of one vendor, each with the button that plays it; the first list carries the speed for all. */
const Group = ({ group, isFirst, isLoading, props, on }: GroupProps): ReactElement => {
    const isPlaying = props.run?.isPlaying === true
    const rowOf = (row: StoryRow) => ({
        id: row.id,
        title: row.title,
        description: row.length,
        ...(group.vendor === null ? {} : { leading: { icon: vendorLogoSources[group.vendor] } }),
        control: (
            <IconButton
                source={ICON_SOURCES.play}
                label={row.play}
                variant="link"
                isDisabled={props.isPending || isPlaying}
                onPress={() => on.play(row.id)}
            />
        ),
    })
    return (
        <Section
            kind="list"
            title={group.title === "" ? props.words.title : group.title}
            isLoading={isLoading}
            action={
                isFirst ? (
                    <Tabs
                        appearance="primary"
                        label={props.words.speed}
                        items={[
                            { id: "1", label: props.words.speeds[1] },
                            { id: "3", label: props.words.speeds[3] },
                        ]}
                        selectedKey={String(props.speed)}
                        onSelect={(key) => on.speed(key === "3" ? 3 : 1)}
                    />
                ) : null
            }
            items={group.rows.map((row) => rowOf(row))}
            empty={null}
        />
    )
}

type RunProps = DemoStoriesBaseProps & { readonly run: StoryRunView }

/** One playing: each step with the time the app took, or why it did not do it. */
const Run = ({ run, props, on }: RunProps): ReactElement => (
    <SurfaceCard label={props.words.title}>
        <Stack gap="section">
            <Stack gap="identity">
                <Text isStrong>{run.title}</Text>
                {run.customer === "" ? null : (
                    <Text role="caption" tone="muted">
                        {run.customer}
                    </Text>
                )}
                {run.ending === "" ? null : (
                    <Text role="caption" tone="muted">
                        {run.ending}
                    </Text>
                )}
            </Stack>
            <Stepper
                label={run.title}
                orientation="vertical"
                size="dense"
                marks="symbol"
                currentStepId={run.currentId}
                stateLabel={(state) => (state === "current" ? undefined : props.words.states[state])}
                steps={run.steps.map(({ id, label, state, note, took }) => ({
                    id,
                    label,
                    state,
                    ...(note === "" ? {} : { description: note }),
                    ...(took === "" ? {} : { meta: took }),
                }))}
            />
            <Cluster gap="identity">
                {run.isPlaying ? (
                    <Button isPending={props.isPending} onPress={on.stop}>
                        {props.words.stop}
                    </Button>
                ) : (
                    <>
                        <Button isPending={props.isPending} onPress={on.again}>
                            {props.words.again}
                        </Button>
                        <Button onPress={on.back}>{props.words.back}</Button>
                    </>
                )}
                {run.phone === null ? null : <Button href={run.phone.href}>{run.phone.label}</Button>}
            </Cluster>
        </Stack>
    </SurfaceCard>
)

type ListsProps = DemoStoriesBaseProps & { readonly groups: ReadonlyArray<StoryGroup>; readonly isLoading: boolean }

const Lists = ({ groups, isLoading, ...rest }: ListsProps): ReactElement => {
    const [first, ...others] = groups.map((group, index) => (
        <Group key={group.id} group={group} isFirst={index === 0} isLoading={isLoading} {...rest} />
    ))
    return (
        <Stack gap="region">
            {first}
            {others.length === 0 ? null : <Grid kind="sections">{others}</Grid>}
        </Stack>
    )
}

/** The demo stories: one press plays a real situation, and its steps are followed here while the phone moves. */
export const DemoStoriesBase = (props: DemoStoriesBaseProps): ReactElement | null => {
    const { isEvery, part, groups, labels } = props.props
    const run = part === "list" ? null : props.props.run
    const isListed = part !== "run" && (isEvery || props.props.run === null)
    if (run === null && !isListed) return null
    return (
        <Stack gap="region">
            {run === null || !isEvery ? null : (
                <Grid kind="sections">
                    <Run run={run} {...props} />
                </Grid>
            )}
            {run === null || isEvery ? null : <Run run={run} {...props} />}
            {isListed ? (
                <SlotView
                    slot={groups}
                    placeholder={BONES}
                    labels={labels}
                    onRetry={props.on.retry}
                    render={(read, isLoading) => <Lists groups={read} isLoading={isLoading} {...props} />}
                />
            ) : null}
        </Stack>
    )
}
