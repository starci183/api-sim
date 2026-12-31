import { Alert, Cluster, RadioGroup, Select, Stack, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SlotLabels, WorkbenchChoice } from "@/modules/types"

/** The words of the scenarios. */
export interface VendorScenarioWords {
    readonly label: string
    readonly previous: string
    readonly next: string
    readonly scope: string
    readonly errorKind: string
    readonly restore: string
}

/** What happens while the vendor does not behave as usual. */
export interface ScenarioWarning {
    readonly title: string
    readonly description: string
    readonly scope: string
    /** Before or after the work, for the scenario that answers 500; else an empty string. */
    readonly errorKind: string
}

/** The scenario that is on. */
export interface ScenarioView {
    readonly mode: string
    /** Null while the vendor behaves as usual. */
    readonly warning: ScenarioWarning | null
}

/** What was said once and needs no answer. */
export interface ScenarioNotice {
    readonly tone: "informative" | "negative"
    readonly title: string
    readonly description: string
}

/** What the block draws. */
export interface VendorScenarioView {
    readonly words: VendorScenarioWords
    readonly current: DataSlot<ScenarioView>
    readonly labels: SlotLabels
    readonly modes: ReadonlyArray<WorkbenchChoice>
    readonly scopes: ReadonlyArray<WorkbenchChoice>
    readonly errorKinds: ReadonlyArray<WorkbenchChoice>
    readonly notice: ScenarioNotice | null
    /** Drawn as one closed field: where the scenarios do not fit on a line, and until the scenario is read. */
    readonly isFolded: boolean
    /** The scenarios do not fit on a line: the field that stays carries its name. */
    readonly isNarrow: boolean
    /**
     * A preview draws the two apart: `field` is the name beside one closed field, for the head of the page, with what was
     * said once; `warning` is what the chosen scenario does now. Both together where it is left out.
     */
    readonly part: "field" | "warning" | undefined
}

/** What the block reports. */
export interface VendorScenarioActions {
    readonly mode: (mode: string) => void
    readonly scope: (scope: string) => void
    readonly errorKind: (kind: string) => void
    readonly restore: () => void
    readonly retry: () => void
}

/** Props for {@link VendorScenarioBase}. */
export type VendorScenarioBaseProps = {
    readonly props: VendorScenarioView
    readonly on: VendorScenarioActions
}

const PLACEHOLDER: ScenarioView = { mode: "normal", warning: null }

const asOptions = (choices: ReadonlyArray<WorkbenchChoice>) =>
    choices.map((choice) => ({ value: choice.id, label: choice.label }))

type WarningProps = VendorScenarioBaseProps & { readonly warning: ScenarioWarning }

/** What is going on, how long it lasts and the way back. */
const Warning = ({ warning, props, on }: WarningProps): ReactElement => (
    <Alert
        tone="cautionary"
        urgency="polite"
        title={warning.title}
        description={warning.description}
        form={
            <Stack gap="row">
                {warning.errorKind === "" ? null : (
                    <RadioGroup
                        label={props.words.errorKind}
                        options={asOptions(props.errorKinds)}
                        value={warning.errorKind}
                        onValueChange={on.errorKind}
                    />
                )}
                <RadioGroup
                    label={props.words.scope}
                    isLabelHidden
                    options={asOptions(props.scopes)}
                    value={warning.scope}
                    onValueChange={on.scope}
                />
            </Stack>
        }
        action={{ label: props.words.restore, onAction: on.restore }}
    />
)

type ChooserProps = VendorScenarioBaseProps & { readonly mode: string; readonly isLoading: boolean }

/** The name beside one closed field, as the head of a page holds it. */
const HeadField = ({ mode, isLoading, props, on }: ChooserProps): ReactElement => (
    <Cluster gap="inline" justify="between">
        <Text role="caption" tone="muted">
            {props.words.label}
        </Text>
        <Select
            label={props.words.label}
            isLabelHidden
            options={props.modes}
            value={mode}
            isLoading={isLoading}
            onValueChange={(next) => (next === null ? undefined : on.mode(next))}
        />
    </Cluster>
)

const Chooser = ({ mode, isLoading, props, on }: ChooserProps): ReactElement =>
    props.isFolded ? (
        <Select
            label={props.words.label}
            isLabelHidden={!props.isNarrow}
            options={props.modes}
            value={mode}
            isLoading={isLoading}
            onValueChange={(next) => (next === null ? undefined : on.mode(next))}
        />
    ) : (
        // a strip of tabs draws no name of its own: the title says what they choose, as the closed field does
        <Stack gap="row">
            <Text role="title.section">{props.words.label}</Text>
            <Tabs
                kind="filter"
                shape="pill"
                label={props.words.label}
                labelVisibility="always"
                scrollPreviousLabel={props.words.previous}
                scrollNextLabel={props.words.next}
                items={props.modes}
                selectedKey={mode}
                onSelect={on.mode}
            />
        </Stack>
    )

const Current = ({ props, on }: VendorScenarioBaseProps): ReactElement => (
    <SlotView
        slot={props.current}
        placeholder={PLACEHOLDER}
        labels={props.labels}
        onRetry={on.retry}
        render={(current, isLoading) => {
            const Field = props.part === "field" ? HeadField : Chooser
            return (
                <Stack gap="row">
                    {props.part === "warning" ? null : (
                        <Field mode={current.mode} isLoading={isLoading} props={props} on={on} />
                    )}
                    {props.part === "field" || current.warning === null ? null : (
                        <Warning warning={current.warning} props={props} on={on} />
                    )}
                </Stack>
            )
        }}
    />
)

const VendorScenarioView = ({ props, on }: VendorScenarioBaseProps): ReactElement => (
    <Stack gap="row">
        <Current props={props} on={on} />
        {props.notice === null || props.part === "warning" ? null : (
            <Alert tone={props.notice.tone} title={props.notice.title} description={props.notice.description} />
        )}
    </Stack>
)

/** How the simulated vendor behaves now, and what that does to the app under test. */
export const VendorScenarioBase = (props: VendorScenarioBaseProps): ReactElement | null => {
    // the warning alone takes no room while the vendor behaves as usual
    const { current, part } = props.props
    if (part === "warning" && !("items" in current && Boolean(current.items?.warning))) return null
    return <VendorScenarioView {...props} />
}
