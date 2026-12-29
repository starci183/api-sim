import {
    Alert,
    AlertDialog,
    Button,
    Cluster,
    Disclosure,
    Input,
    RadioGroup,
    Stack,
    Text,
    type ActOutcome,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** One choice of a group. */
export interface ControlOption {
    readonly value: string
    readonly label: string
}

/** The words of the control bar. */
export interface VendorControlsWords {
    readonly title: string
    readonly mode: string
    readonly scope: string
    readonly errorKind: string
    readonly speed: string
    readonly time: string
    readonly forwardHour: string
    readonly forwardDay: string
    readonly customHours: string
    readonly forward: string
    readonly restore: string
    readonly reset: string
    readonly resetTitle: string
    readonly resetDescription: string
    readonly cancel: string
}

/** The mode of the vendor as the bar draws it. */
export interface ControlsModeView {
    readonly mode: string
    readonly scope: string
    readonly errorKind: string
    readonly speed: string
    /** The uses left of a mode set for the next time, or an empty string. */
    readonly remainingText: string
}

/** What the control bar draws. */
export interface VendorControlsView {
    readonly words: VendorControlsWords
    readonly current: DataSlot<ControlsModeView>
    readonly labels: SlotLabels
    readonly isExpanded: boolean
    readonly modeOptions: ReadonlyArray<ControlOption>
    readonly scopeOptions: ReadonlyArray<ControlOption>
    readonly errorKindOptions: ReadonlyArray<ControlOption>
    readonly speedOptions: ReadonlyArray<ControlOption>
    readonly customHours: string
    readonly isPending: boolean
    readonly problem: string
    /** What the expired mode did when it went straight back to normal, or an empty string. */
    readonly notice: string
}

/** What the control bar reports. */
export interface VendorControlsActions {
    readonly expand: (isExpanded: boolean) => void
    readonly mode: (value: string) => void
    readonly scope: (value: string) => void
    readonly errorKind: (value: string) => void
    readonly speed: (value: string) => void
    readonly hours: (value: string) => void
    readonly forwardHour: () => void
    readonly forwardDay: () => void
    readonly forwardTyped: () => void
    readonly restore: () => void
    readonly reset: () => Promise<ActOutcome>
    readonly retry: () => void
}

/** Props for {@link VendorControlsBase}. */
export type VendorControlsBaseProps = {
    readonly props: VendorControlsView
    readonly on: VendorControlsActions
}

const PLACEHOLDER: ControlsModeView = {
    mode: "normal",
    scope: "once",
    errorKind: "before",
    speed: "real",
    remainingText: "",
}

/** What the mode groups draw. */
interface ModesProps extends VendorControlsBaseProps {
    readonly current: ControlsModeView
}

const Modes = ({ current, props, on }: ModesProps): ReactElement => (
    <Stack gap="row">
        <RadioGroup
            label={props.words.mode}
            orientation="horizontal"
            options={[...props.modeOptions]}
            value={current.mode}
            onValueChange={on.mode}
        />
        {current.mode === "error" ? (
            <RadioGroup
                label={props.words.errorKind}
                orientation="horizontal"
                options={[...props.errorKindOptions]}
                value={current.errorKind}
                onValueChange={on.errorKind}
            />
        ) : null}
        <RadioGroup
            label={props.words.scope}
            orientation="horizontal"
            options={[...props.scopeOptions]}
            value={current.scope}
            onValueChange={on.scope}
        />
        {current.remainingText === "" ? null : <Text tone="muted">{current.remainingText}</Text>}
        <RadioGroup
            label={props.words.speed}
            orientation="horizontal"
            options={[...props.speedOptions]}
            value={current.speed}
            onValueChange={on.speed}
        />
    </Stack>
)

const Clock = ({ props, on }: VendorControlsBaseProps): ReactElement => (
    <Stack gap="row" align="start">
        <Text>{props.words.time}</Text>
        <Cluster gap="inline" align="end">
            <Button variant="border" onPress={on.forwardHour}>
                {props.words.forwardHour}
            </Button>
            <Button variant="border" onPress={on.forwardDay}>
                {props.words.forwardDay}
            </Button>
            <Input
                id="clock-hours"
                name="clockHours"
                label={props.words.customHours}
                autoComplete="off"
                value={props.customHours}
                onValueChange={on.hours}
            />
            <Button variant="border" onPress={on.forwardTyped}>
                {props.words.forward}
            </Button>
            <Button variant="link" onPress={on.restore}>
                {props.words.restore}
            </Button>
        </Cluster>
    </Stack>
)

const Bar = ({ props, on }: VendorControlsBaseProps): ReactElement => (
    <Stack gap="section">
        <SlotView
            slot={props.current}
            placeholder={PLACEHOLDER}
            labels={props.labels}
            onRetry={on.retry}
            render={(current) => <Modes current={current} props={props} on={on} />}
        />
        <Clock props={props} on={on} />
        <Stack gap="inline" align="start">
            <AlertDialog
                title={props.words.resetTitle}
                description={props.words.resetDescription}
                tone="negative"
                confirmLabel={props.words.reset}
                cancelLabel={props.words.cancel}
                onConfirm={on.reset}
                trigger={
                    <Button variant="danger" isPending={props.isPending}>
                        {props.words.reset}
                    </Button>
                }
            />
        </Stack>
    </Stack>
)

const VendorControlsView = ({ props, on }: VendorControlsBaseProps): ReactElement => (
    <Stack gap="row">
        {props.problem === "" ? null : <Alert tone="negative" title={props.problem} />}
        {props.notice === "" ? null : <Alert tone="informative" title={props.notice} />}
        <Disclosure
            title={props.words.title}
            headingLevel={2}
            isExpanded={props.isExpanded}
            onExpandedChange={on.expand}
            body={<Bar props={props} on={on} />}
        />
    </Stack>
)

/** The bar under a vendor's window: its mode, its retries, the simulated clock and the reset; folded on a phone. */
export const VendorControlsBase = (props: VendorControlsBaseProps): ReactElement => <VendorControlsView {...props} />
