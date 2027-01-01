import {
    Accordion,
    AlertDialog,
    Button,
    Cluster,
    Disclosure,
    Divider,
    Input,
    RadioGroup,
    Stack,
    Text,
    type ActOutcome,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { WorkbenchChoice } from "@/modules/types"

/** The words of the clock and of the reset. */
export interface VendorControlsWords {
    readonly title: string
    /** What is set now, said while the block is closed. */
    readonly summary: string
    readonly speed: string
    readonly time: string
    readonly timeHint: string
    readonly forwardHour: string
    readonly forwardDay: string
    readonly customHours: string
    readonly hoursError: string
    readonly forward: string
    readonly restore: string
    readonly reset: string
    readonly resetTitle: string
    readonly resetDescription: string
    readonly confirm: string
    readonly cancel: string
}

/** What the block draws. */
export interface VendorControlsView {
    readonly words: VendorControlsWords
    readonly speed: string
    readonly speeds: ReadonlyArray<WorkbenchChoice>
    readonly hours: string
    readonly isPending: boolean
    readonly isListed: boolean
    /** Only an operator moves the clock, for it is one for every shop. */
    readonly canMoveClock: boolean
}

/** What the block reports. */
export interface VendorControlsActions {
    readonly speed: (speed: string) => void
    readonly hours: (hours: string) => void
    readonly forwardHour: () => void
    readonly forwardDay: () => void
    readonly forwardTyped: () => void
    readonly restore: () => void
    readonly reset: () => Promise<ActOutcome>
}

/** Props for {@link VendorControlsBase}. */
export type VendorControlsBaseProps = {
    readonly props: VendorControlsView
    readonly on: VendorControlsActions
}

const Time = ({ props }: VendorControlsBaseProps): ReactElement => (
    <Stack gap="identity">
        <Text>{props.words.time}</Text>
        <Text role="caption" tone="muted">
            {props.words.timeHint}
        </Text>
    </Stack>
)

const Clock = ({ props, on }: VendorControlsBaseProps): ReactElement => (
    <Stack gap="row">
        <Time props={props} on={on} />
        <Cluster gap="inline">
            <Button variant="border" isDisabled={props.isPending} onPress={on.forwardHour}>
                {props.words.forwardHour}
            </Button>
            <Button variant="border" isDisabled={props.isPending} onPress={on.forwardDay}>
                {props.words.forwardDay}
            </Button>
        </Cluster>
        <Input
            id="clock-hours"
            name="clockHours"
            label={props.words.customHours}
            autoComplete="off"
            value={props.hours}
            onValueChange={on.hours}
            {...(props.words.hoursError === "" ? {} : { errorMessage: props.words.hoursError, isInvalid: true })}
        />
        <Cluster gap="inline">
            <Button
                variant="border"
                isDisabled={props.isPending || props.words.hoursError !== ""}
                onPress={on.forwardTyped}
            >
                {props.words.forward}
            </Button>
            <Button variant="link" isDisabled={props.isPending} onPress={on.restore}>
                {props.words.restore}
            </Button>
        </Cluster>
    </Stack>
)

const Open = ({ props, on }: VendorControlsBaseProps): ReactElement => (
    <Stack gap="section">
        <RadioGroup
            label={props.words.speed}
            options={props.speeds.map((each) => ({ value: each.id, label: each.label }))}
            value={props.speed}
            onValueChange={on.speed}
        />
        {props.canMoveClock ? <Clock props={props} on={on} /> : <Time props={props} on={on} />}
        <Stack gap="inline" align="start">
            <AlertDialog
                title={props.words.resetTitle}
                description={props.words.resetDescription}
                tone="negative"
                confirmLabel={props.words.confirm}
                cancelLabel={props.words.cancel}
                onConfirm={on.reset}
                trigger={<Button variant="danger">{props.words.reset}</Button>}
            />
        </Stack>
    </Stack>
)

const VendorControlsView = ({ props, on }: VendorControlsBaseProps): ReactElement => {
    const { title, summary } = props.words
    const body = <Open props={props} on={on} />
    // in a list of folded parts it stands as one of its rows, under a line of its own
    return props.isListed ? (
        <>
            <Divider />
            <Accordion label={title} items={[{ id: "clock", title, summary, content: body }]} headingLevel={2} />
        </>
    ) : (
        <Disclosure title={title} summary={summary} headingLevel={2} body={body} />
    )
}

/** The simulated clock, the speed of the retries and the reset of one vendor's data, folded under what is set now. */
export const VendorControlsBase = (props: VendorControlsBaseProps): ReactElement => <VendorControlsView {...props} />
